from datetime import datetime
import json
import os
import sys
import time
from dotenv import load_dotenv
from PIL import Image
from qdrant_client import QdrantClient
import redis
from sentence_transformers import SentenceTransformer

# 반드시 ai_worker, backend 임포트보다 맨 위에 위치해야 함!
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_worker.vision_model import SkinLesionGradCAM
from backend import models
from backend.database import SessionLocal

load_dotenv()

# 1. Redis 보안 연결
REDIS_HOST = os.getenv("REDIS_HOST", "127.0.0.1")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD")
if not REDIS_PASSWORD:
    raise RuntimeError("REDIS_PASSWORD is missing in .env")

redis_client = redis.Redis(
    host=REDIS_HOST,
    port=REDIS_PORT,
    password=REDIS_PASSWORD,
    decode_responses=True,
    socket_timeout=30,
    socket_connect_timeout=5,
    health_check_interval=30,
)
QUEUE_NAME = "mediguide:analysis_queue"

# 2. Qdrant 벡터 DB 연결 & 임베딩 모델 사전 로드
QDRANT_HOST = os.getenv("QDRANT_HOST", "127.0.0.1")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", 6333))
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")
COLLECTION_NAME = "mediguide_knowledge"

qdrant_url = f"http://{QDRANT_HOST}:{QDRANT_PORT}"
if QDRANT_API_KEY:
    qdrant_client = QdrantClient(
        url=qdrant_url,
        api_key=QDRANT_API_KEY,
    )
else:
    qdrant_client = QdrantClient(
        url=qdrant_url,
    )

print("⏳ [AI Worker] 임베딩 모델(BAAI/bge-m3) 로딩 중...")
embedder = SentenceTransformer("BAAI/bge-m3")
print("⏳ [AI Worker] 피부 병변 PyTorch & Grad-CAM 모델 로딩 중...")
vision_analyzer = SkinLesionGradCAM()

# 3. 부위별 표준 FTU(Finger Tip Unit) 매핑 테이블 (프론트엔드 코드 전체 호환, 1 FTU = 0.5g)
FTU_MAP = {
    "FACE": ("얼굴 및 목 전체", 2.5),
    "NECK": ("목 부위", 1.0),
    "ARM": ("한쪽 팔 전체", 3.0),
    "UPPER_EXTREMITY": ("한쪽 팔·손 부위", 3.0),
    "HANDS_FEET": ("한쪽 손 또는 발", 1.0),
    "TRUNK": ("몸통 앞면 또는 뒷면", 7.0),
    "LEG": ("한쪽 다리 전체", 6.0),
    "LOWER_EXTREMITY": ("한쪽 다리·발 부위", 6.0),
    "INTERTRIGINUOUS": ("접히는 부위·사타구니·겨드랑이", 1.5),
}

ACUTE_RED_FLAG_KEYWORDS = [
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


def detect_acute_trauma_or_burn(symptoms: list, user_memo: str = "", pain_score: int = 0):
    """급성 화상·물집·진물·고통증 등 스테로이드 자가 도포 금기 징후 감지"""
    combined_text = f"{' '.join(symptoms or [])} {user_memo or ''}".strip()
    matched_keywords = [kw for kw in ACUTE_RED_FLAG_KEYWORDS if kw in combined_text]
    is_severe_pain = int(pain_score or 0) >= 8

    if not matched_keywords and not is_severe_pain:
        return False, ""

    reasons = []
    if matched_keywords:
        reasons.append(f"급성 위험 징후({', '.join(dict.fromkeys(matched_keywords))})")
    if is_severe_pain:
        reasons.append(f"극심한 통증({pain_score}/10점)")
    return True, " 및 ".join(reasons)


def sync_task_status(db, task_id: str, status: str, progress: int, message: str):
    """Redis 실시간 캐시와 MySQL 작업 상태를 동시에 동기화"""
    redis_client.hset(
        f"task:{task_id}",
        mapping={
            "status": status,
            "progress": str(progress),
            "message": message,
        },
    )
    task = db.query(models.AnalysisTask).filter(models.AnalysisTask.task_id == task_id).first()
    if task:
        task.status = status
        task.progress_percent = progress
        if status == "COMPLETED":
            task.completed_at = datetime.utcnow()
        db.commit()


# 질환별 특화 생활 관리 가이드 사전
DISEASE_LIFESTYLE_MAP = {
    "지루성 피부염": "과도한 유분·알코올성 화장품 사용을 피하고, 두피·안면 피지 조절과 충분한 수면을 유지하세요.",
    "아토피 피부염": "실내 습도를 45~55%로 유지하고, 면 소재 의류 착용 및 하루 2회 이상 세라마이드 보습제를 도포하세요.",
    "접촉성 피부염": "최근 새로 사용한 화장품·금속·세제 등 의심 접촉 물질을 즉시 중단하고 냉찜질로 열감을 진정시키세요.",
    "건선": "병변 부위의 각질을 억지로 떼어내지 말고(쾨브너 현상 주의), 보습제를 두껍게 발라 각질 탈락을 완화하세요.",
    "표재성 진균 감염": "환부를 항상 건조하고 통풍이 잘되게 유지하며, 가족 간 수건·발매트 공동 사용을 피하세요.",
}

# Qdrant 미수록 피부과·약국 다빈도 의약품 상세 임상 사전 (등급·성분·DUR 메타데이터)
EXTENDED_DRUG_CATALOG = {
    "비판텐연고": {
        "ingredient": "덱스판테놀 50mg/g (5%)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "BARRIER_REPAIR",
        "guidance_summary": (
            "효능·효과: 기저귀 발진, 건조·갈라진 피부 장벽 회복 및 경미한 피부염 보조. "
            "용법·용량: 환부를 청결히 한 뒤 1일 1~수회 얇게 펴 바릅니다. "
            "주의사항: 스테로이드나 항생제가 없는 순한 보습·재생 연고이나, 진물·고름이 동반된 감염성 상처 위에는 두껍게 밀폐 도포하지 마세요."
        ),
    },
    "프로토픽연고0.1%": {
        "ingredient": "타크로리무스수화물 0.1% (비스테로이드 면역조절제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "CALCINEURIN_INHIBITOR",
        "guidance_summary": (
            "효능·효과: 중등도~중증 아토피 피부염 치료 (스테로이드 외용제 대체 가능). "
            "용법·용량: 1일 2회 환부에 얇게 펴 바르며, 호전 시 도포 횟수를 줄입니다. "
            "주의사항: 도포 초기 일시적인 화끈거림·따가움이 있을 수 있으며, 사용 중 강한 자외선 노출과 감염 부위 도포를 피하세요."
        ),
    },
    "엘리델크림1%": {
        "ingredient": "피메크로리무스 1% (비스테로이드 면역조절제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "CALCINEURIN_INHIBITOR",
        "guidance_summary": (
            "효능·효과: 얼굴·목 등 민감 부위의 경증~중등도 아토피 피부염 완화. "
            "용법·용량: 1일 2회 건조한 피부에 얇게 바른 뒤 흡수되면 보습제를 사용합니다. "
            "주의사항: 피부 위축 부작용이 적으나 세균·바이러스성 피부 감염 부위에는 사용하지 마세요."
        ),
    },
    "라미실크림1%": {
        "ingredient": "테르비나핀염산염 1% (항진균제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "ANTIFUNGAL",
        "guidance_summary": (
            "효능·효과: 무좀·체부백선·완선·어루러기 등 피부 사상균(곰팡이) 감염 치료. "
            "용법·용량: 환부를 깨끗이 씻고 완전히 건조한 뒤 1일 1~2회 병변과 주변부까지 얇게 바릅니다. "
            "주의사항: 증상이 가라앉아도 재발 방지를 위해 권장 기간(1~2주)을 채워 사용하며, 스테로이드 연고와 임의 혼용을 피하세요."
        ),
    },
    "카네스텐크림": {
        "ingredient": "클로트리마졸 1% (광범위 항진균제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "ANTIFUNGAL",
        "guidance_summary": (
            "효능·효과: 피부사상균증, 칸디다증, 어루러기 등 진균성 피부 질환 치료. "
            "용법·용량: 1일 2~3회 환부에 얇게 바르고 가볍게 문질러 흡수시킵니다. "
            "주의사항: 습진과 진균 감염은 육안으로 구분이 어려우므로 스테로이드제와 동시에 임의 도포하지 마세요."
        ),
    },
    "후시딘연고": {
        "ingredient": "퓨시드산나트륨 2% (국소 항생제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "ANTIBIOTIC",
        "guidance_summary": (
            "효능·효과: 농가진, 모낭염, 상처·긁힘에 의한 2차 세균 감염 치료. "
            "용법·용량: 환부를 청결히 한 뒤 1일 1~2회 적당량을 얇게 도포합니다. "
            "주의사항: 항생제 내성 방지를 위해 1주일 이내 단기 사용을 원칙으로 하며, 광범위한 화상에는 전문의 진료가 우선입니다."
        ),
    },
   "마데카솔케어연고": {
        "ingredient": "센텔라정량추출물 10mg/g + 네오마이신황산염 3.5mg/g",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "WOUND_ANTIBIOTIC",
        "guidance_summary": (
            "[상처 치유 + 국소 항생제 복합] "
            "효능·효과: 긁힌 상처, 찰과상 등 2차 세균 감염 우려가 있는 경미한 상처 치유 보조. "
            "용법·용량: 상처 부위를 소독·건조한 뒤 1일 1~2회 적당량을 바릅니다. "
            "주의사항: 아미노글리코사이드계 항생제 과민증 환자는 사용을 피하고, 광범위 상처나 1주 이상 연속 연용은 권장하지 않습니다."
        ),
    },
    "미보연고": {
        "ingredient": "베타-시토스테롤 0.25% (생약 추출 연고)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "BURN_CARE",
        "guidance_summary": (
            "[화상·열감 초기 보호 외용제] "
            "효능·효과: 1도 및 경미한 2도 화상의 통증 완화 및 습윤 환경 보호. "
            "용법·용량: 화상 부위를 식힌 뒤 1mm 두께로 가볍게 펴 바르고 4~6시간마다 교체합니다. "
            "주의사항: 물집이 넓게 잡히거나 진물·고열이 동반된 심한 화상은 자가 처치를 멈추고 즉시 응급실·화상 전문의를 방문하세요."
        ),
    },
    "다이보베트연고": {
        "ingredient": "칼시포트리올 · 베타메타손디프로피오네이트 (스테로이드 2등급 복합제)",
        "potency": 2,
        "safe_for_face": False,
        "drug_class": "STEROID_COMBO",
        "guidance_summary": (
            "효능·효과: 성인 판상 건선의 국소 치료 (비타민D 유도체 + 강력 스테로이드 2등급 복합). "
            "용법·용량: 1일 1회 환부에만 얇게 도포하며, 주당 최대 사용량(100g)을 초과하지 않도록 주의합니다. "
            "주의사항: 얼굴·접히는 부위·급성 화상 부위 도포를 금하며, 다른 스테로이드 연고와 중복 사용하지 마세요."
        ),
    },
    "지르텍정10mg": {
        "ingredient": "세티리진염산염 10mg (2세대 경구 항히스타민제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "ORAL_ANTIHISTAMINE",
        "guidance_summary": (
            "효능·효과: 두드러기, 알레르기성 피부염에 동반되는 심한 가려움(소양증) 완화. "
            "용법·용량: 성인 기준 1일 1회 1정(10mg)을 물과 함께 복용합니다. "
            "주의사항: 개인에 따라 졸음·나른함이 나타날 수 있으므로 복용 후 운전 및 음주를 피하세요."
        ),
    },
    "에스로반연고": {
        "ingredient": "무피로신 20mg/g (2%)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "ANTIBIOTIC",
        "guidance_summary": (
            "[국소 항생제 연고] "
            "효능·효과: 농가진, 모낭염, 종기 및 2차 세균 감염된 습진·외상 병변의 국소 치료. "
            "용법·용량: 환부에 1일 2~3회 소량을 최대 10일간 얇게 바릅니다. "
            "주의사항: 항생제 내성 방지를 위해 증상이 호전되면 임의 장기 연용을 피하고, 눈·코 점막 내부에는 직접 넣지 마세요."
        ),
    },
    "알레그라정180mg": {
        "ingredient": "펙소페나딘염산염 180mg (2세대 항히스타민제)",
        "potency": 0,
        "safe_for_face": True,
        "drug_class": "ANTIHISTAMINE",
        "guidance_summary": (
            "[졸음이 적은 2세대 경구 항히스타민제] "
            "효능·효과: 만성 특발성 두드러기 및 알레르기성 가려움증(소양증) 완화. "
            "용법·용량: 성인 기준 1일 1회 1정(180mg)을 물과 함께 식전에 복용합니다. "
            "주의사항: 자몽주스·오렌지주스·사과주스나 제산제와 함께 복용하면 약물 흡수가 떨어지므로 물로 복용하세요."
        ),
    },
}


def _normalize_drug_key(name: str) -> str:
    """용량·제형 단위를 제거해 약품명 핵심 키워드만 비교"""
    cleaned = (name or "").strip().lower()
    for token in ["0.05%", "0.15%", "0.1%", "1%", "10mg", "500mg", "5mg", "연고", "크림", "겔", "정", "액"]:
        cleaned = cleaned.replace(token, "")
    return cleaned

def _extract_str_list(val) -> list:
    """리스트 또는 JSON/쉼표 문자열을 안전하게 문자열 리스트로 변환"""
    if not val:
        return []
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    if isinstance(val, str):
        s = val.strip()
        if s.startswith("["):
            try:
                parsed = json.loads(s)
                if isinstance(parsed, list):
                    return [str(x).strip() for x in parsed if str(x).strip()]
            except Exception:
                pass
        return [x.strip() for x in s.split(",") if x.strip()]
    return []


def _build_personal_condition_warnings(
    allergies: list,
    underlying_conditions: list,
    body_part: str,
    meds: list,
    steroid_drugs_found: list,
    is_pregnant: bool,
) -> list:
    """문진 폼에서 체크한 약물 알레르기 이력 및 기저질환·특수 상태 맞춤 DUR 경고 생성"""
    warnings = []
    cond_upper = [c.upper() for c in (underlying_conditions or [])]
    cond_joined = " ".join(underlying_conditions or [])
    allergy_joined = " ".join(allergies or [])

    # 1) 기저질환 및 특수 상태 검증
    if is_pregnant:
        if steroid_drugs_found:
            warnings.append({
                "severity": "HIGH",
                "warning_type": "PREGNANCY_STEROID_CAUTION",
                "drug_name": f"임신·수유부 주의 ({', '.join(steroid_drugs_found)})",
                "message": (
                    f"임신 또는 수유 중에는 외용 스테로이드제({', '.join(steroid_drugs_found)})의 광범위·장기 사용 시 "
                    "전신 흡수 위험이 있으므로 반드시 산부인과·피부과 전문의 확인 후 최소량만 사용하세요."
                ),
                "source_id": "PERSONAL_CONDITION_DUR",
            })
        else:
            warnings.append({
                "severity": "MODERATE",
                "warning_type": "PREGNANCY_GENERAL_NOTICE",
                "drug_name": "임신 중 또는 수유부 안전 안내",
                "message": (
                    "임신·수유부 상태가 선택되었습니다. 고용량 스테로이드, 레티노이드(비타민A 유도체) 및 일부 경구 약물은 "
                    "태아·수유아에 영향을 줄 수 있으므로 모든 약물 사용 전 전문의·약사와 상담하세요."
                ),
                "source_id": "PERSONAL_CONDITION_DUR",
            })

    if any(k in c for c in cond_upper for k in ["PEDIATRIC", "INFANT", "CHILD"]) or any(k in cond_joined for k in ["영유아", "소아"]):
        warnings.append({
            "severity": "HIGH" if steroid_drugs_found else "MODERATE",
            "warning_type": "PEDIATRIC_SAFETY_CAUTION",
            "drug_name": "영유아·소아 환자 강도·도포량 주의",
            "message": (
                f"영유아·소아는 성인보다 피부 흡수율이 높아 외용 스테로이드({', '.join(steroid_drugs_found)}) 사용 시 "
                "부신 억제·피부 위축 위험이 크므로 반드시 소아용 약한 등급 처방과 최소량(FTU)을 확인하세요."
                if steroid_drugs_found
                else "영유아·소아 환자가 선택되었습니다. 성인용 고강도 외용제·경구약 임의 사용을 피하고 연령·체중에 맞는 소아 처방을 확인하세요."
            ),
            "source_id": "PERSONAL_CONDITION_DUR",
        })

    if any("DIABETES" in c for c in cond_upper) or "당뇨" in cond_joined:
        warnings.append({
            "severity": "MODERATE",
            "warning_type": "DIABETES_SKIN_CAUTION",
            "drug_name": "당뇨병 기저질환 안전 주의",
            "message": (
                f"당뇨병 환자는 외용 스테로이드({', '.join(steroid_drugs_found)}) 도포 시 국소 면역 저하로 "
                "2차 세균·진균 감염 위험이 커지고 상처 치유가 지연될 수 있으므로 발·상처 부위 사용에 각별히 주의하세요."
                if steroid_drugs_found
                else "당뇨병 기저질환이 선택되었습니다. 피부 상처 회복이 느리고 2차 감염 위험이 높으므로 수포·진물·발 병변 발생 시 조기에 전문의 진료를 받으세요."
            ),
            "source_id": "PERSONAL_CONDITION_DUR",
        })

    if any(k in c for c in cond_upper for k in ["HYPERTENSION", "CARDIO"]) or any(k in cond_joined for k in ["고혈압", "심혈관"]):
        warnings.append({
            "severity": "MODERATE",
            "warning_type": "CARDIOVASCULAR_CAUTION",
            "drug_name": "고혈압·심혈관 질환 복약 주의",
            "message": (
                "고혈압·심혈관 질환이 선택되었습니다. 일부 경구 항히스타민제(혈관수축제 복합제)나 전신 스테로이드·소염진통제는 "
                "혈압 상승 및 심혈관 약물 상호작용을 유발할 수 있으므로 복용 중인 혈압약을 의료진에게 먼저 알리세요."
            ),
            "source_id": "PERSONAL_CONDITION_DUR",
        })

    if any(k in c for c in cond_upper for k in ["GLAUCOMA", "CATARACT"]) or any(k in cond_joined for k in ["녹내장", "백내장"]):
        warnings.append({
            "severity": "HIGH" if (body_part in ("FACE", "NECK") or steroid_drugs_found) else "MODERATE",
            "warning_type": "OCULAR_STEROID_CAUTION",
            "drug_name": "녹내장·백내장 (안면·눈가 스테로이드 주의)",
            "message": (
                "녹내장·백내장 이력이 선택되었습니다. 얼굴·눈 주위에 외용 스테로이드제를 도포하면 안압 상승으로 "
                "녹내장이 악화되거나 백내장 위험이 높아지므로 눈 주변 도포를 절대 피하세요."
            ),
            "source_id": "PERSONAL_CONDITION_DUR",
        })

    # 2) 약물 알레르기 이력 검증
    if "스테로이드" in allergy_joined:
        warnings.append({
            "severity": "HIGH",
            "warning_type": "ALLERGY_STEROID_ALERT",
            "drug_name": "약물 알레르기 주의 (스테로이드 외용제 과민증)",
            "message": (
                f"스테로이드 외용제 과민증이 등록되어 있으나 스테로이드 성분({', '.join(steroid_drugs_found)})이 입력되었습니다. "
                "접촉 알레르기·발진 악화 위험이 있으므로 즉시 사용을 중단하고 비스테로이드 대체제 여부를 확인하세요."
                if steroid_drugs_found
                else "스테로이드 외용제 과민증이 등록되었습니다. 모든 외용 스테로이드 성분 도포를 피하고 진료 시 알레르기 이력을 먼저 고지하세요."
            ),
            "source_id": "PERSONAL_ALLERGY_DUR",
        })

    if "항히스타민" in allergy_joined:
        ah_keywords = ["지르텍", "에바스텔", "알레그라", "세티리진", "에바스틴", "펙소페나딘", "로라타딘", "클로르페니라민"]
        matched_ah = [m for m in meds if any(k in m for k in ah_keywords)]
        warnings.append({
            "severity": "HIGH" if matched_ah else "MODERATE",
            "warning_type": "ALLERGY_ANTIHISTAMINE_ALERT",
            "drug_name": "약물 알레르기·과민 주의 (항히스타민제)",
            "message": (
                f"항히스타민제 졸음·과민 이력이 등록되어 있으나 관련 약물({', '.join(matched_ah)})이 입력되었습니다. "
                "심한 졸음·어지러움·과민 반응 위험이 있으므로 복용 및 운전·위험 기계 조작을 피하고 대체 처방을 상담하세요."
                if matched_ah
                else "항히스타민제 졸음·과민 이력이 등록되었습니다. 가려움 완화용 경구 항히스타민제(지르텍·에바스텔·알레그라 등) 복용 시 "
                "과도한 진정·과민 반응이 나타날 수 있으므로 처방 전 의사·약사에게 알리세요."
            ),
            "source_id": "PERSONAL_ALLERGY_DUR",
        })

    if "항생제" in allergy_joined:
        ab_keywords = ["에스로반", "후시딘", "마데카솔", "무피로신", "퓨시드산", "네오마이신"]
        matched_ab = [m for m in meds if any(k in m for k in ab_keywords)]
        warnings.append({
            "severity": "HIGH" if matched_ab else "MODERATE",
            "warning_type": "ALLERGY_ANTIBIOTIC_ALERT",
            "drug_name": "약물 알레르기 주의 (항생제 과민 이력)",
            "message": (
                f"항생제 알레르기 이력이 등록되어 있습니다. 입력하신 국소 항생제({', '.join(matched_ab)}) 및 "
                "2차 감염 치료용 경구 항생제 사용 전 교차 과민 반응 여부를 반드시 의사·약사와 확인하세요."
                if matched_ab
                else "항생제(페니실린·마크로라이드 등) 알레르기가 등록되었습니다. 2차 세균 감염 치료를 위해 경구·외용 항생제를 처방받을 때 반드시 알레르기 이력을 고지하세요."
            ),
            "source_id": "PERSONAL_ALLERGY_DUR",
        })

    if "진통소염제" in allergy_joined or "NSAID" in allergy_joined.upper():
        warnings.append({
            "severity": "MODERATE",
            "warning_type": "ALLERGY_NSAID_ALERT",
            "drug_name": "약물 알레르기 주의 (진통소염제·NSAIDs)",
            "message": (
                "진통소염제(NSAIDs) 알레르기 이력이 등록되었습니다. 통증·염증 완화를 위한 이부프로펜·나프록센·아스피린 및 "
                "외용 소염진통 겔·파스 사용 시 두드러기·혈관부종이 유발될 수 있으므로 성분 확인 전 사용을 피하세요."
            ),
            "source_id": "PERSONAL_ALLERGY_DUR",
        })

    if "라놀린" in allergy_joined or "보습제" in allergy_joined:
        warnings.append({
            "severity": "MODERATE",
            "warning_type": "ALLERGY_EXCIPIENT_ALERT",
            "drug_name": "접촉 알레르기 주의 (라놀린·연고 기제 성분)",
            "message": (
                "라놀린·보습제 성분 접촉 알레르기가 등록되었습니다. 일부 연고·크림·보습제에 포함된 라놀린·향료·방부제가 "
                "접촉 피부염을 악화시킬 수 있으므로 무향료·라놀린 프리(Lanolin-free) 제품인지 확인 후 소량 테스트하여 사용하세요."
            ),
            "source_id": "PERSONAL_ALLERGY_DUR",
        })

    return warnings


def run_rag_and_dur_pipeline(
    body_part: str,
    symptoms: list,
    meds: list,
    user: models.User,
    primary_disease: str = "",
    is_acute_red_flag: bool = False,
    acute_reason: str = "",
    low_confidence_flag: bool = False,
    allergies: list = None,
    underlying_conditions: list = None,
):
    """Qdrant 벡터 검색 리랭킹 + 입력 약품 전용 DUR 안전 필터링 + 급성 외상·화상 차단 파이프라인"""
    meds_str = ", ".join(meds) if meds else "처방약 미입력"
    symptoms_str = ", ".join(symptoms) if symptoms else "일반 피부 발진"

    # (1) 검색 질의 구성 및 벡터 임베딩
    query_text = f"질환: {primary_disease}, 부위: {body_part}, 증상: {symptoms_str}, 처방의약품: {meds_str} 복약 주의사항 및 FTU 도포법"
    query_vector = embedder.encode(query_text).tolist()

    # (2) Qdrant 상위 8개 후보 문서 검색 후 실제 입력 약품 우선 리랭킹
    raw_hits = qdrant_client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        limit=8,
    ).points

    def is_user_med(doc_drug_name: str) -> bool:
        doc_key = _normalize_drug_key(doc_drug_name)
        if not doc_key:
            return False
        for m in meds:
            m_key = _normalize_drug_key(m)
            if m_key and (m_key in doc_key or doc_key in m_key or m in doc_drug_name or doc_drug_name in m):
                return True
        return False

    hits = sorted(raw_hits, key=lambda h: (1 if is_user_med(h.payload.get("drug_name", "")) else 0, h.score), reverse=True)

    dur_warnings = []
    medication_guide = []
    retrieved_sources = []
    steroid_drugs_found = []
    matched_user_meds = set()

    # [안전 최우선] 급성 화상·물집·진물·극심한 통증 감지 시 자가 연고 도포 중단 경고 최상단 삽입
    if is_acute_red_flag:
        dur_warnings.append({
            "severity": "HIGH",
            "warning_type": "ACUTE_TRAUMA_OR_BURN_CONTRAINDICATION",
            "drug_name": "자가 외용제 · 스테로이드 도포 주의",
            "message": (
                f"{acute_reason} 소견이 함께 확인되었습니다. 화상, 물집(수포), 진물 또는 급성 외상 부위에 "
                "일반 피부염용 스테로이드 연고를 임의로 바르면 2차 세균 감염 및 상처 치유 지연 위험이 크므로 "
                "도포를 즉시 중단하고 전문의 또는 응급 진료를 받으세요."
            ),
            "source_id": "CLINICAL_SAFETY_TRIAGE",
        })

    for hit in hits:
        payload = hit.payload
        doc_id = payload.get("doc_id", "UNKNOWN")
        drug_name = payload.get("drug_name", "")
        potency = int(payload.get("steroid_potency_class", 0) or 0)
        safe_for_face = payload.get("safe_for_face", True)
        prescribed = is_user_med(drug_name)

        if prescribed:
            for m in meds:
                m_key = _normalize_drug_key(m)
                if m_key and (m_key in _normalize_drug_key(drug_name) or _normalize_drug_key(drug_name) in m_key):
                    matched_user_meds.add(m)

        # 인용 근거 출처 기록 (최대 4건)
        if (prescribed or hit.score >= 0.52) and len(retrieved_sources) < 4:
            retrieved_sources.append({
                "doc_id": doc_id,
                "organization": payload.get("organization", "식약처/학회 지침"),
                "title": drug_name,
                "similarity_score": round(hit.score, 4),
            })

        # DUR 안전 경고는 사용자가 실제로 입력한 약품(prescribed=True)에만 적용
        if prescribed:
            if potency > 0 and drug_name not in steroid_drugs_found:
                steroid_drugs_found.append(drug_name)

            if is_acute_red_flag and potency > 0:
                dur_warnings.append({
                    "severity": "HIGH",
                    "warning_type": "STEROID_CONTRAINDICATED_IN_ACUTE_LESION",
                    "drug_name": drug_name,
                    "message": (
                        f"보유하신 '{drug_name}'(스테로이드 {potency}등급)는 화상·수포·개방성 상처에 사용 시 "
                        "면역 억제로 인한 감염 악화 위험이 있으므로 의사 처방 확인 전 절대 바르지 마세요."
                    ),
                    "source_id": doc_id,
                })

            if body_part == "FACE" and (not safe_for_face or (1 <= potency <= 3)):
                dur_warnings.append({
                    "severity": "HIGH",
                    "warning_type": "BODY_PART_CONTRAINDICATION",
                    "drug_name": drug_name,
                    "message": (
                        f"'{drug_name}'(스테로이드 {potency}등급)는 안면부(얼굴) 사용 시 피부 위축 및 "
                        "모세혈관 확장 위험이 매우 높으므로 전문의 확인 전 도포를 중단하세요."
                    ),
                    "source_id": doc_id,
                })
            elif body_part == "NECK" and (1 <= potency <= 2):
                dur_warnings.append({
                    "severity": "HIGH",
                    "warning_type": "NECK_HIGH_POTENCY_CAUTION",
                    "drug_name": drug_name,
                    "message": (
                        f"'{drug_name}'(스테로이드 {potency}등급)는 피부가 얇은 목(경부) 부위에 장기 도포 시 "
                        "국소 부작용 위험이 높으므로 최소량 단기 사용만 권장됩니다."
                    ),
                    "source_id": doc_id,
                })

            if user and user.is_pregnant_or_nursing and potency > 0:
                dur_warnings.append({
                    "severity": "MODERATE",
                    "warning_type": "PREGNANCY_CAUTION",
                    "drug_name": drug_name,
                    "message": f"임신/수유 중에는 외용 스테로이드제('{drug_name}')의 광범위·장기 사용 전 반드시 전문의와 상담하세요.",
                    "source_id": doc_id,
                })

            if payload.get("category") != "대한피부과학회 진료지침":
                if not any(g["drug_name"] == drug_name for g in medication_guide):
                    medication_guide.append({
                        "drug_name": drug_name,
                        "ingredient": payload.get("ingredient", "-"),
                        "guidance_summary": payload.get("text", ""),
                        "source_id": doc_id,
                    })

    antifungal_drugs_found = []

    # Qdrant DB에 없는 사용자 입력 약품도 상세 임상 사전 및 DUR 규칙과 연동하여 포함
    for m in meds:
        if m not in matched_user_meds and not any(m in g["drug_name"] for g in medication_guide):
            catalog_item = EXTENDED_DRUG_CATALOG.get(m)
            if catalog_item:
                potency = int(catalog_item.get("potency", 0) or 0)
                safe_for_face = catalog_item.get("safe_for_face", True)
                drug_class = catalog_item.get("drug_class", "")

                if potency > 0 and m not in steroid_drugs_found:
                    steroid_drugs_found.append(m)
                if drug_class == "ANTIFUNGAL" and m not in antifungal_drugs_found:
                    antifungal_drugs_found.append(m)

                if is_acute_red_flag and potency > 0:
                    dur_warnings.append({
                        "severity": "HIGH",
                        "warning_type": "STEROID_CONTRAINDICATED_IN_ACUTE_LESION",
                        "drug_name": m,
                        "message": (
                            f"보유하신 '{m}'(스테로이드 {potency}등급)는 화상·수포·개방성 상처에 사용 시 "
                            "면역 억제로 인한 감염 악화 위험이 있으므로 의사 처방 확인 전 절대 바르지 마세요."
                        ),
                        "source_id": "EXTENDED_DUR_CATALOG",
                    })

                if body_part == "FACE" and (not safe_for_face or (1 <= potency <= 3)):
                    dur_warnings.append({
                        "severity": "HIGH",
                        "warning_type": "BODY_PART_CONTRAINDICATION",
                        "drug_name": m,
                        "message": (
                            f"'{m}'(스테로이드 {potency}등급)는 안면부(얼굴) 사용 시 피부 위축 및 "
                            "모세혈관 확장 위험이 매우 높으므로 전문의 확인 전 도포를 중단하세요."
                        ),
                        "source_id": "EXTENDED_DUR_CATALOG",
                    })

                if user and user.is_pregnant_or_nursing and potency > 0:
                    dur_warnings.append({
                        "severity": "MODERATE",
                        "warning_type": "PREGNANCY_CAUTION",
                        "drug_name": m,
                        "message": f"임신/수유 중에는 외용 스테로이드제('{m}')의 광범위·장기 사용 전 반드시 전문의와 상담하세요.",
                        "source_id": "EXTENDED_DUR_CATALOG",
                    })

                medication_guide.append({
                    "drug_name": m,
                    "ingredient": catalog_item["ingredient"],
                    "guidance_summary": catalog_item["guidance_summary"],
                    "source_id": "MFDS_EXTENDED_DB",
                })
            else:
                is_oral = any(k in m for k in ["정", "캡슐", "시럽", "타이레놀"])
                guide_text = (
                    "효능·효과: 입력하신 경구 의약품의 통증·발열 또는 알레르기 증상 완화 보조. "
                    "용법·용량: 처방전 또는 약봉투에 기재된 1회 복용량과 간격을 준수하세요. "
                    "주의사항: 중복 성분 복용 및 복용 중 음주를 피하고 이상 반응 시 복용을 중단하세요."
                    if is_oral
                    else "효능·효과: 입력하신 국소 외용제의 환부 보호 및 증상 완화 보조. "
                    "용법·용량: 환부를 깨끗이 씻고 건조한 뒤 1일 1~2회 얇게 펴 바르세요. "
                    "주의사항: 화상·물집·진물 부위에는 임의 도포를 피하고 1주 이상 호전이 없으면 전문의와 상담하세요."
                )
                medication_guide.append({
                    "drug_name": m,
                    "ingredient": "사용자 입력 의약품",
                    "guidance_summary": guide_text,
                    "source_id": "USER_INPUT_MED",
                })

    # [핵심 차단] 급성 화상·수포·고통증 의심 또는 저신뢰도(50% 미만)일 때는 스테로이드 등 참고 약물 자동 추천 차단
    if not is_acute_red_flag and not low_confidence_flag:
        for hit in hits:
            payload = hit.payload
            drug_name = payload.get("drug_name", "")
            if not is_user_med(drug_name) and payload.get("category") != "대한피부과학회 진료지침" and hit.score >= 0.58:
                ref_title = f"[질환 참고 약물] {drug_name}"
                if not any(g["drug_name"] == ref_title for g in medication_guide):
                    medication_guide.append({
                        "drug_name": ref_title,
                        "ingredient": payload.get("ingredient", "-"),
                        "guidance_summary": payload.get("text", ""),
                        "source_id": payload.get("doc_id", "RAG_REF"),
                    })
                    break

    # Rule-Based DUR 3: 사용자가 실제로 입력한 외용 스테로이드가 2종 이상일 때만 중복 경고
    if len(steroid_drugs_found) >= 2:
        dur_warnings.append({
            "severity": "MODERATE",
            "warning_type": "DUPLICATE_STEROID_THERAPY",
            "drug_name": ", ".join(steroid_drugs_found),
            "message": (
                f"입력하신 외용 스테로이드 제제 {len(steroid_drugs_found)}종({', '.join(steroid_drugs_found)})이 동시에 확인되었습니다. "
                "동일 부위 중복 도포 시 전신 흡수 및 피부 위축 위험이 커지므로 부위별 구분 사용 여부를 의사·약사와 확인하세요."
            ),
            "source_id": "MFDS_DUR_DUPLICATE",
        })

    # Rule-Based DUR 4: 항진균제(무좀·백선약)와 외용 스테로이드 동시 입력 시 진균 악화 경고
    if antifungal_drugs_found and steroid_drugs_found:
        dur_warnings.append({
            "severity": "MODERATE",
            "warning_type": "ANTIFUNGAL_STEROID_COUSE_CAUTION",
            "drug_name": f"{', '.join(antifungal_drugs_found)} + {', '.join(steroid_drugs_found)}",
            "message": (
                "항진균제(곰팡이 치료제)와 국소 스테로이드 연고가 함께 입력되었습니다. "
                "진균 감염 부위에 스테로이드를 함께 바르면 일시적으로 가려움이 줄어드는 듯 보이나 곰팡이가 번져 악화될 수 있으므로 의사 지시 없이 병용하지 마세요."
            ),
            "source_id": "CLINICAL_DUR_ANTIFUNGAL",
        })

        # Rule-Based DUR 5: 문진 폼에서 선택한 약물 알레르기 이력 및 기저질환·특수 상태 맞춤 경고
    is_pregnant = bool(
        (user and getattr(user, "is_pregnant_or_nursing", False))
        or any("PREGNANT" in c.upper() or "임신" in c or "수유" in c for c in (underlying_conditions or []))
    )
    personal_warnings = _build_personal_condition_warnings(
        allergies=allergies or [],
        underlying_conditions=underlying_conditions or [],
        body_part=body_part,
        meds=meds,
        steroid_drugs_found=steroid_drugs_found,
        is_pregnant=is_pregnant,
    )
    dur_warnings.extend(personal_warnings)

    # (3) 부위별 FTU 정량 도포 가이드 계산
    part_label, ftu_amount = FTU_MAP.get(body_part, ("해당 환부", 2.0))
    if is_acute_red_flag:
        ftu_instruction = (
            f"급성 화상·물집·진물 또는 심한 통증 징후가 감지되어 자가 연고(FTU) 도포를 권장하지 않습니다. "
            f"흐르는 차가운 물로 열감을 식힌 뒤 깨끗한 멸균 거즈로 보호하고 전문의 진료를 받으세요."
        )
    else:
        ftu_instruction = (
            f"검지 손가락 끝마디 한 줄(1 FTU = 약 0.5g) 기준으로 {part_label}에는 "
            f"약 {ftu_amount} FTU({round(ftu_amount * 0.5, 2)}g)를 보습제 도포 15분 후 얇게 펴 바릅니다."
        )

    ftu_dosage_guide = {
        "body_part": body_part,
        "body_part_label": part_label,
        "recommended_ftu": ftu_amount,
        "recommended_grams": round(ftu_amount * 0.5, 2),
        "instruction": ftu_instruction,
    }

    # (4) 질환별 맞춤 생활 습관 가이드 조립
    if is_acute_red_flag:
        base_lifestyle = [
            "[급성 외상·화상 우선 수칙] 집에 있는 스테로이드 연고나 민간요법(치약·알코올 등)을 절대 바르지 마세요.",
            "열감이나 화끈거림이 있을 때는 흐르는 차가운 물(얼음 직접 접촉 금지)로 10~15분간 식혀주세요.",
            "물집(수포)은 터뜨리지 말고 깨끗한 멸균 거즈로 덮어 보호한 뒤 피부과 또는 응급실을 방문하세요.",
        ]
    else:
        base_lifestyle = [
            "미온수(32~34°C)로 자극이 적은 약산성 세정제를 사용해 짧게 세안하세요.",
            "세안 후 3분 이내에 무향료·저자극 보습제를 충분히 도포하세요.",
        ]
        disease_tip = DISEASE_LIFESTYLE_MAP.get(primary_disease)
        if disease_tip:
            base_lifestyle.insert(0, f"[{primary_disease} 맞춤 관리] {disease_tip}")

    return dur_warnings, medication_guide, ftu_dosage_guide, retrieved_sources, base_lifestyle


def run_worker():
    redis_client.ping()
    print("🚀 [AI Worker] Redis, MySQL, Qdrant RAG 엔진 준비 완료! 작업 대기 중...")

    while True:
        try:
            task_item = redis_client.blpop(QUEUE_NAME, timeout=5)
        except redis.exceptions.TimeoutError:
            continue

        if not task_item:
            continue

        _, raw_data = task_item
        task_data = json.loads(raw_data)
        task_id = task_data["task_id"]
        record_id = task_data["record_id"]
        user_id = task_data.get("user_id", 1)
        body_part = task_data["body_part"]
        symptoms = task_data.get("symptoms", [])
        meds = task_data.get("current_medications", [])
        allergies = _extract_str_list(task_data.get("allergies"))
        underlying_conditions = _extract_str_list(task_data.get("underlying_conditions"))

        print(f"📥 작업 수신: {task_id} (Record #{record_id}, 부위: {body_part}, 약물: {meds})")
        db = SessionLocal()
        image_path = None

        try:
            user = db.query(models.User).filter(models.User.user_id == user_id).first()
            record = db.query(models.SkinRecord).filter(models.SkinRecord.record_id == record_id).first()
            pain_score = record.pain_score if record else int(task_data.get("pain_score", 0) or 0)
            user_memo = record.user_memo if record else task_data.get("user_memo", "")

            is_acute_red_flag, acute_reason = detect_acute_trauma_or_burn(
                symptoms=symptoms,
                user_memo=user_memo,
                pain_score=pain_score,
            )

            image_path = task_data.get("image_path", "uploads/sample_lesion.jpg")

            # 사진 미첨부 시 기본 샘플 이미지가 없으면 임시 RGB 이미지 생성
            if not os.path.exists(image_path):
                os.makedirs(os.path.dirname(image_path) or "uploads", exist_ok=True)
                Image.new("RGB", (224, 224), color=(235, 195, 195)).save(image_path, format="JPEG")

            # 1단계: 실제 PyTorch 피부 병변 스크리닝 및 Grad-CAM 히트맵 생성
            sync_task_status(db, task_id, "SCREENING", 40, "PyTorch AI 피부 병변 분석 및 Grad-CAM 히트맵 생성 중...")
            vision_result = vision_analyzer.predict_and_explain(
                image_path=image_path,
                body_part=body_part,
                symptoms=symptoms,
                pain_score=pain_score,
                user_memo=user_memo,
            )

            # 저신뢰도(15% 미만) 오인식 차단 방어 로직
            raw_conf = float(vision_result.get("confidence_score", 0))
            norm_conf = raw_conf / 100.0 if raw_conf > 1.0 else raw_conf
            if norm_conf < 0.15:
                sync_task_status(
                    db,
                    task_id,
                    "LOW_CONFIDENCE",
                    100,
                    "피부 병변을 명확히 인식할 수 없습니다. 초점을 맞춰 다시 촬영하거나 전문의와 상담하세요.",
                )
                print(f"⚠️ [저신뢰도 차단] Task {task_id} (신뢰도: {raw_conf})")
                continue

            low_confidence_flag = norm_conf < 0.50 or bool(vision_result.get("is_uncertain_ood", False))

            lesion_img = db.query(models.LesionImage).filter(models.LesionImage.record_id == record_id).first()
            if lesion_img:
                lesion_img.gradcam_image_url = vision_result["gradcam_path"]
                db.commit()

            # 2단계: 실제 Qdrant RAG 검색 및 DUR 안전 필터링 실행
            sync_task_status(db, task_id, "RAG_GENERATING", 75, "Qdrant 벡터 DB 의약품·FTU 지침 검색 및 DUR 대조 중...")
            dur_warnings, medication_guide, ftu_dosage_guide, retrieved_sources, custom_lifestyle = run_rag_and_dur_pipeline(
                body_part=body_part,
                symptoms=symptoms,
                meds=meds,
                user=user,
                primary_disease=vision_result["primary_disease_name"],
                is_acute_red_flag=is_acute_red_flag,
                acute_reason=acute_reason,
                low_confidence_flag=low_confidence_flag,
                allergies=allergies,
                underlying_conditions=underlying_conditions,
            )
        
            # 3단계: MySQL SCREENING_RESULTS 저장 (급성 외상·화상 및 저신뢰도 안전 문구 반영)
            if is_acute_red_flag:
                final_risk = "EMERGENCY_ER" if (pain_score >= 8 or any(k in acute_reason for k in ["화상", "고열", "수포", "물집"])) else "HIGH_URGENT"
            elif dur_warnings:
                final_risk = "HIGH_URGENT"
            else:
                final_risk = vision_result["risk_level"]

            finding_summary = vision_result["visual_finding_summary"]

            screening = models.ScreeningResult(
                task_id=task_id,
                primary_disease_code=vision_result["primary_disease_code"],
                primary_disease_name=vision_result["primary_disease_name"],
                confidence_score=vision_result["confidence_score"],
                top3_candidates=vision_result["top3_candidates"],
                risk_level=final_risk,
                visual_finding_summary=finding_summary,
            )
            db.add(screening)

            # 4단계: MySQL HEALTH_GUIDES 저장
            if is_acute_red_flag:
                doctor_questions = [
                    "화상·수포 또는 급성 외상 부위에 적합한 소독 및 드레싱 처치는 무엇인가요?",
                    "2차 세균 감염 예방을 위해 항생제 연고나 경구약 처방이 필요한 상태인가요?",
                    "물집(수포) 및 삼출물 관리를 위해 집에서 주의해야 할 드레싱 교체 주기는 어떻게 되나요?",
                ]
            else:
                doctor_questions = [
                    f"'{vision_result['primary_disease_name']}' 소견에 대해 현재 처방받은 외용제의 강도가 적절할까요?",
                    "증상 호전 후 연고를 중단하고 보습제만 유지하는 시점은 언제가 좋을까요?",
                    "항히스타민제 복용 후 졸음이 나타날 경우 복용 시간대를 조절해도 될까요?",
                ]

            guide = models.HealthGuide(
                task_id=task_id,
                dur_warnings=dur_warnings,
                medication_guide=medication_guide,
                ftu_dosage_guide=ftu_dosage_guide,
                lifestyle_guide=custom_lifestyle,
                doctor_questions=doctor_questions,
                retrieved_sources=retrieved_sources,
            )
            db.add(guide)
            db.commit()

            # 5단계: 완료 동기화
            sync_task_status(db, task_id, "COMPLETED", 100, "RAG 기반 분석 및 가이드 생성이 완료되었습니다.")
            print(f"✅ [RAG + DB 저장 완료] Task {task_id} (검색 근거 {len(retrieved_sources)}건, DUR 경고 {len(dur_warnings)}건, 급성차단={is_acute_red_flag})")

        except Exception as e:
            db.rollback()
            sync_task_status(db, task_id, "FAILED", 0, f"처리 중 오류 발생: {str(e)}")
            print(f"❌ 작업 실패: {task_id} - {e}")
        finally:
            db.close()
            # 추론 완료 후 원본 업로드 이미지 즉시 파기 (샘플 이미지 제외)
            if image_path and "sample_lesion" not in image_path and os.path.exists(image_path):
                try:
                    os.remove(image_path)
                except OSError:
                    pass


if __name__ == "__main__":
    run_worker()