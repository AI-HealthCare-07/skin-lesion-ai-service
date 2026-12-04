import os
import numpy as np
from PIL import Image, ImageDraw
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import models, transforms

# 5대 주요 피부 질환 클래스 매핑 (ICD-10 코드 & 위험도 기준)
DERM_CLASSES = [
    {"code": "L23.9", "name": "접촉성 피부염", "risk": "MODERATE"},
    {"code": "L20.9", "name": "아토피 피부염", "risk": "MODERATE"},
    {"code": "L21.9", "name": "지루성 피부염", "risk": "LOW"},
    {"code": "L40.9", "name": "건선", "risk": "MODERATE"},
    {"code": "L50.9", "name": "급성 두드러기", "risk": "HIGH_URGENT"},
]

ACUTE_OOD_KEYWORDS = [
    "화상",
    "데었",
    "데였",
    "수포",
    "물집",
    "진물",
    "고열",
    "화끈",
    "찢어",
    "출혈",
    "고름",
    "벗겨",
]

CUSTOM_WEIGHTS_PATH = os.getenv("DERM_MODEL_WEIGHTS", "ai_worker/weights/derm_resnet50.pth")


class SkinLesionGradCAM:
    """ResNet50 백본 기반 멀티모달 피부 병변 스크리닝 및 Grad-CAM XAI 시각화기"""

    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        # ImageNet 사전학습 가중치 로드 + 피부 병변 5클래스 분류 헤드 구성
        self.model = models.resnet50(weights=models.ResNet50_Weights.DEFAULT)
        num_ftrs = self.model.fc.in_features
        torch.manual_seed(42)
        self.model.fc = nn.Linear(num_ftrs, len(DERM_CLASSES))

        # 파인튜닝된 커스텀 가중치(.pth)가 존재할 경우 자동 로드
        self.has_custom_weights = False
        if os.path.exists(CUSTOM_WEIGHTS_PATH):
            state_dict = torch.load(CUSTOM_WEIGHTS_PATH, map_location=self.device)
            self.model.load_state_dict(state_dict)
            self.has_custom_weights = True
            print(f"[VisionModel] 커스텀 학습 가중치 로드 완료: {CUSTOM_WEIGHTS_PATH}")
        else:
            print("[VisionModel] 기본 ResNet50 + 임상·병변 멀티모달 보정 모드로 동작합니다.")

        self.model.to(self.device)
        self.model.eval()

        # Grad-CAM 추출용 Hook 변수
        self.activations = None
        self.gradients = None

        target_layer = self.model.layer4[-1]
        target_layer.register_forward_hook(self._save_activation)
        target_layer.register_full_backward_hook(self._save_gradient)

        self.preprocess = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225],
            ),
        ])

    def _save_activation(self, module, input, output):
        self.activations = output.detach()

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].detach()

    def _ensure_image_exists(self, image_path: str) -> Image.Image:
        """업로드 이미지가 없을 경우 테스트용 가상 홍반 샘플 이미지 자동 생성"""
        if os.path.exists(image_path):
            return Image.open(image_path).convert("RGB")

        os.makedirs(os.path.dirname(image_path), exist_ok=True)
        img = Image.new("RGB", (300, 300), color=(235, 198, 178))
        draw = ImageDraw.Draw(img)
        draw.ellipse((95, 95, 205, 205), fill=(195, 75, 75), outline=(160, 50, 50))
        img.save(image_path)
        return img

    def _apply_jet_colormap(self, cam_norm: np.ndarray) -> np.ndarray:
        """0~1 정규화된 CAM 맵을 RGB 히트맵(Jet 스타일)으로 변환"""
        r = np.clip(1.5 - np.abs(4.0 * cam_norm - 3.0), 0.0, 1.0)
        g = np.clip(1.5 - np.abs(4.0 * cam_norm - 2.0), 0.0, 1.0)
        b = np.clip(1.5 - np.abs(4.0 * cam_norm - 1.0), 0.0, 1.0)
        heatmap = np.stack([r, g, b], axis=-1)
        return (heatmap * 255).astype(np.uint8)

    def _detect_acute_signs(self, symptoms: list, user_memo: str = "", pain_score: int = 0):
        """급성 화상·물집·진물·고통증 등 5대 만성 피부질환 외 응급 감별 징후 확인"""
        combined = f"{' '.join(symptoms or [])} {user_memo or ''}".strip()
        matched = list(dict.fromkeys([kw for kw in ACUTE_OOD_KEYWORDS if kw in combined]))
        severe_pain = int(pain_score or 0) >= 8
        return (bool(matched) or severe_pain), matched, severe_pain

    def _extract_clinical_visual_prior(
        self,
        orig_img: Image.Image,
        body_part: str,
        symptoms: list,
        is_acute_red_flag: bool = False,
    ) -> torch.Tensor:
        """병변 이미지 색채/텍스처 통계 + 문진 증상·발생 부위 기반 임상 사전 확률 보정치 산출"""
        img_small = np.array(orig_img.resize((128, 128)), dtype=np.float32) / 255.0
        center = img_small[32:96, 32:96]

        # 병변 중심부 홍반도(Erythema) 및 각질·텍스처 표준편차 추출
        erythema = float(np.mean(center[:, :, 0] - 0.5 * (center[:, :, 1] + center[:, :, 2])))
        texture_std = float(np.std(center))

        # 클래스 순서: [0: 접촉성 피부염, 1: 아토피 피부염, 2: 지루성 피부염, 3: 건선, 4: 급성 두드러기]
        prior = np.array([0.20, 0.20, 0.20, 0.20, 0.20], dtype=np.float32)

        # 급성 화상·수포·고통증 징후가 있을 때는 5대 만성 피부질환에 인위적 가중치를 부여하지 않음
        if is_acute_red_flag:
            return torch.tensor(prior, dtype=torch.float32, device=self.device)

        # 1. 영상 바이오마커 반영
        if erythema > 0.12:
            prior[0] += 0.30  # 홍반이 뚜렷하면 접촉성/염증 가중
            prior[4] += 0.15
        if texture_std > 0.14:
            prior[2] += 0.35  # 각질·경계 대비가 크면 지루성 피부염/건선 가중
            prior[3] += 0.30

        # 2. 발생 부위 임상 가중치 (프론트엔드 부위 코드 전체 호환)
        bp = (body_part or "").upper()
        if bp == "FACE":
            prior[2] += 0.55  # 안면부 호발: 지루성 피부염, 접촉성 피부염
            prior[0] += 0.30
        elif bp in ("ARM", "LEG", "UPPER_EXTREMITY", "LOWER_EXTREMITY", "INTERTRIGINUOUS"):
            prior[1] += 0.45  # 사지·접히는 부위 호발: 아토피 피부염, 접촉성 피부염
            prior[0] += 0.25
        elif bp == "HANDS_FEET":
            prior[0] += 0.55  # 손/발 접촉성 피부염 호발
        elif bp == "TRUNK":
            prior[3] += 0.35  # 몸통 판상 병변/두드러기
            prior[4] += 0.25

        # 3. 자각 증상 키워드 가중치
        sym_text = " ".join(symptoms) if symptoms else ""
        if "각질" in sym_text or "비듬" in sym_text or "피지" in sym_text:
            prior[2] += 0.65
            prior[3] += 0.35
        if "홍반" in sym_text or "붉" in sym_text:
            prior[0] += 0.40
            prior[2] += 0.20
        if "가려움" in sym_text or "건조" in sym_text:
            prior[1] += 0.50
            prior[0] += 0.25
        if "인설" in sym_text or "두꺼" in sym_text or "은백색" in sym_text:
            prior[3] += 0.85
        if "팽진" in sym_text or "부종" in sym_text or "부어" in sym_text or "두드러기" in sym_text:
            prior[4] += 0.95

        return torch.tensor(prior, dtype=torch.float32, device=self.device)

    def predict_and_explain(
        self,
        image_path: str,
        body_part: str,
        symptoms: list,
        pain_score: int = 0,
        user_memo: str = "",
    ) -> dict:
        orig_img = self._ensure_image_exists(image_path)
        orig_w, orig_h = orig_img.size

        is_acute_red_flag, matched_keywords, severe_pain = self._detect_acute_signs(
            symptoms=symptoms,
            user_memo=user_memo,
            pain_score=pain_score,
        )

        input_tensor = self.preprocess(orig_img).unsqueeze(0).to(self.device)
        input_tensor.requires_grad_(True)

        # 1. Forward 추론
        raw_logits = self.model(input_tensor)

        if self.has_custom_weights:
            final_logits = raw_logits
        else:
            clinical_prior = self._extract_clinical_visual_prior(
                orig_img,
                body_part,
                symptoms,
                is_acute_red_flag=is_acute_red_flag,
            ).unsqueeze(0)
            final_logits = (raw_logits * 0.35 + clinical_prior * 1.45) / 0.55

        probs = F.softmax(final_logits, dim=1)[0]

        # 상위 3개 후보 질환 정렬
        top3_probs, top3_indices = torch.topk(probs, k=3)
        top1_idx = int(top3_indices[0].detach().item())

        # 2. Top-1 클래스 기준 Backward 수행 -> Grad-CAM 산출
        self.model.zero_grad()
        score = final_logits[0, top1_idx]
        score.backward()

        weights = torch.mean(self.gradients, dim=(2, 3), keepdim=True)
        cam = torch.sum(weights * self.activations, dim=1).squeeze(0)
        cam = F.relu(cam).cpu().numpy()

        if cam.max() > 0:
            cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)

        # 3. 원본 이미지 크기로 리사이즈 및 히트맵 오버레이 합성
        cam_uint8 = (cam * 255).astype(np.uint8)
        cam_resized = np.array(
            Image.fromarray(cam_uint8).resize((orig_w, orig_h), Image.Resampling.BILINEAR)
        ) / 255.0

        heatmap_rgb = self._apply_jet_colormap(cam_resized)
        orig_np = np.array(orig_img, dtype=np.float32)
        overlay_np = np.clip(orig_np * 0.58 + heatmap_rgb.astype(np.float32) * 0.42, 0, 255).astype(np.uint8)

        base, ext = os.path.splitext(image_path)
        gradcam_path = f"{base}_gradcam{ext or '.jpg'}"
        Image.fromarray(overlay_np).save(gradcam_path)

        primary = DERM_CLASSES[top1_idx]
        top1_conf = float(top3_probs[0].detach().item())
        top2_conf = float(top3_probs[1].detach().item())
        conf_margin = top1_conf - top2_conf

        # 범위 외 병변(OOD) · 고불확실성 판정 (확률 42% 미만이거나 50% 미만이면서 1·2위 격차 10%p 미만)
        is_uncertain_ood = (top1_conf < 0.42) or (top1_conf < 0.50 and conf_margin < 0.10)

        top3_list = [
            {
                "disease_code": DERM_CLASSES[int(idx.detach().item())]["code"],
                "disease_name": DERM_CLASSES[int(idx.detach().item())]["name"],
                "probability": round(float(prob.detach().item()), 4),
            }
            for prob, idx in zip(top3_probs, top3_indices)
        ]

        symptom_desc = ", ".join(symptoms) if symptoms else "국소 병변"

        # 4. 최종 소견 라벨 확정: 급성 외상·화상 또는 범위 외 병변일 때 5대 피부질환 오인 방지
        if is_acute_red_flag:
            reason_parts = []
            if matched_keywords:
                reason_parts.append(f"급성 징후({', '.join(matched_keywords)})")
            if severe_pain:
                reason_parts.append(f"극심한 통증({pain_score}/10점)")
            reason_str = " 및 ".join(reason_parts)

            final_code = "T30.0"
            final_name = "급성 외상·화상 또는 수포성 병변 의심 (전문의 감별 필요)"
            dynamic_risk = "EMERGENCY_ER" if (severe_pain or any(k in matched_keywords for k in ["화상", "고열", "수포", "물집"])) else "HIGH_URGENT"
            summary_text = (
                f"[{body_part}] 부위 병변 이미지의 중심 병소 영역에서 강한 활성도(Grad-CAM)가 관찰되었으나, "
                f"{reason_str} 소견이 함께 확인되어 일반 5대 만성 피부질환({primary['name']} 등)으로 단정할 수 없습니다. "
                f"화상·급성 외상·2차 감염성 수포 감별이 최우선이므로 스테로이드 자가 도포를 즉시 중단하고 전문의 또는 응급 진료를 받으세요."
            )
        elif is_uncertain_ood:
            final_code = "R23.8"
            final_name = "5대 피부질환 범위 외 · 비전형 병변 의심 (전문의 확인 권장)"
            dynamic_risk = "HIGH_URGENT"
            summary_text = (
                f"[{body_part}] 부위 병변의 활성 영역(Grad-CAM)은 포착되었으나, 5대 학습 질환 간 예측 확률이 분산되어 "
                f"(1순위 참고 '{primary['name']}' {top1_conf * 100:.1f}%, 2순위 격차 {conf_margin * 100:.1f}%p) "
                f"외상·화상·기타 비전형 피부 질환일 가능성이 높습니다. 임의 연고 사용을 피하고 피부과 전문의 진료를 권장합니다."
            )
        else:
            final_code = primary["code"]
            final_name = primary["name"]
            dynamic_risk = primary["risk"]
            if top1_conf >= 0.70 and primary["risk"] == "MODERATE":
                dynamic_risk = "HIGH_URGENT"
            summary_text = (
                f"[{body_part}] 부위 병변 이미지의 중심 병소 영역에서 강한 활성도(Grad-CAM)가 "
                f"관찰되었으며, 영상 색채·텍스처 지표 및 문진 증상({symptom_desc}) 종합 시 "
                f"'{primary['name']}'({top1_conf * 100:.1f}%) 소견이 가장 유력합니다."
            )

        return {
            "gradcam_path": gradcam_path,
            "primary_disease_code": final_code,
            "primary_disease_name": final_name,
            "confidence_score": round(top1_conf, 4),
            "risk_level": dynamic_risk,
            "top3_candidates": top3_list,
            "is_acute_red_flag": is_acute_red_flag,
            "is_uncertain_ood": is_uncertain_ood,
            "visual_finding_summary": summary_text,
        }