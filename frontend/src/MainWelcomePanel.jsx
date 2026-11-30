import { useState } from "react";

const SAMPLE_CASES = [
  {
    id: "dur_steroid",
    badge: "DUR 금기 검증 체험",
    badgeColor: "#b45309",
    badgeBg: "#fef3c7",
    title: "안면부 홍반 + 초강력 스테로이드 연고",
    desc: "얼굴 부위와 1등급 스테로이드(더모베이트) 조합 시 식약처 DUR 안전 경고를 즉시 확인합니다.",
    data: {
      bodyPart: "FACE",
      symptoms: "홍반, 각질, 가려움",
      itchScore: 7,
      painScore: 2,
      medications: "더모베이트연고0.05%, 에바스텔정10mg",
      userMemo: "양볼과 코 주변이 붉어지고 각질이 일어나며 가렵습니다.",
      allergies: [],
      conditions: [],
    },
  },
  {
    id: "emergency_flag",
    badge: "응급 트리아제 체험",
    badgeColor: "#b91c1c",
    badgeBg: "#fee2e2",
    title: "고열 · 광범위 수포 · 심한 통증",
    desc: "레드플래그 응급 증상 입력 시 최상단 적색 경보 배너 및 주변 응급실 연계를 확인합니다.",
    data: {
      bodyPart: "TRUNK",
      symptoms: "광범위 수포, 진물, 고열, 심한 화끈거림",
      itchScore: 4,
      painScore: 9,
      medications: "에스로반연고, 타이레놀정500mg",
      userMemo: "어제부터 몸통에 물집이 빠르게 번지고 열이 나며 통증이 심합니다.",
      allergies: ["ANTIBIOTIC"],
      conditions: ["DIABETES"],
    },
  },
  {
    id: "steroid_duplicate",
    badge: "스테로이드 중복 · 강도 비교",
    badgeColor: "#1d4ed8",
    badgeBg: "#dbeafe",
    title: "팔 습진 + 1등급·5등급 스테로이드 중복 보유",
    desc: "강도가 다른 외용 스테로이드 2종 동시 입력 시 동일 효능군 중복 경고와 1~7등급 게이지 차이를 비교합니다.",
    data: {
      bodyPart: "ARM",
      symptoms: "홍반(붉어짐), 각질·인설, 심한 가려움",
      itchScore: 8,
      painScore: 1,
      medications: "더모베이트연고0.05%, 리도멕스크림0.15%, 비판텐연고",
      userMemo: "팔 안쪽 접히는 부위가 붉고 가려워서 집에 있던 연고 두 가지를 같이 바르려 합니다.",
      allergies: [],
      conditions: [],
    },
  },
];

const TARGET_DISEASES = [
  { name: "지루성 피부염", tag: "피지·각질", desc: "두피·안면부 홍반과 노란 인설 동반" },
  { name: "아토피 피부염", tag: "만성·소양", desc: "극심한 가려움과 건조·태선화 병변" },
  { name: "접촉성 피부염", tag: "자극·알레르기", desc: "외부 물질 노출 부위 국소 발진·수포" },
  { name: "건선", tag: "은백색 인설", desc: "경계가 뚜렷한 붉은 판과 두꺼운 각질" },
  { name: "표재성 진균 감염", tag: "백선·칸디다", desc: "고리 모양 경계 확장 및 습윤 부위 병변" },
];

const DAILY_SKIN_ROUTINES = [
  {
    step: "STEP 1 · 세안 (미온수 32~34°C)",
    badge: "자극 최소화",
    badgeColor: "#0369a1",
    badgeBg: "#e0f2fe",
    desc: "뜨거운 물은 피부 지질막을 손상시킵니다. pH 5.5 약산성 클렌저로 1분 이내 부드럽게 세안하고 수건으로 톡톡 두드려 물기를 제거하세요.",
  },
  {
    step: "STEP 2 · 보습 골든타임 (세안 후 3분 이내)",
    badge: "장벽 보호 핵심",
    badgeColor: "#15803d",
    badgeBg: "#dcfce7",
    desc: "수분이 증발하기 전 세라마이드·판테놀 성분의 무향료 보습제를 전신 또는 환부 주변에 충분히 펴 발라 각질층 수분을 잠가줍니다.",
  },
  {
    step: "STEP 3 · 처방 외용제 정량 도포 (보습 15분 후)",
    badge: "1 FTU = 0.5g 준수",
    badgeColor: "#b45309",
    badgeBg: "#fef3c7",
    desc: "보습제가 피부에 흡수된 15분 뒤, 처방받은 연고·크림을 권장 FTU 정량만큼 병변 부위에만 얇게 도포합니다. (보습제와 섞어 바르지 않기)",
  },
  {
    step: "STEP 4 · 외출 자외선 차단 & 야간 소양 관리",
    badge: "색소침착·긁음 예방",
    badgeColor: "#6d28d9",
    badgeBg: "#ede9fe",
    desc: "낮에는 연고 흡수 후 저자극 무기자차 선크림을 덧바르고, 밤에는 실내 습도 45~55% 유지 및 면 소재 잠옷 착용으로 수면 중 긁음을 예방하세요.",
  },
];

const AGGRAVATING_FACTORS = [
  { title: "🌡️ 실내 온·습도 불균형", tip: "적정 습도 45~55%, 실내 온도 20~22°C 유지" },
  { title: "🧴 알코올·향료 화장품", tip: "각질 제거제·스크럽·고농도 AHA/BHA 사용 중단" },
  { title: "👕 합성섬유·울 마찰", tip: "피부에 직접 닿는 의류·침구는 100% 순면 권장" },
  { title: "🍔 고당분·음주·수면부족", tip: "피지 분비 및 히스타민 염증 반응 악화 유발" },
];

// [추가] 고객 신뢰 · 개인정보 안심 배너 데이터
const TRUST_BADGES = [
  {
    icon: "🏛️",
    title: "식약처 · 심평원 기준 검증",
    desc: "e약은요 의약품 정보와 DUR 안전 기준을 바탕으로 부위 금기 및 중복 복약을 점검합니다.",
  },
  {
    icon: "🔒",
    title: "민감 사진 안심 처리",
    desc: "비로그인 체험 시 진단 기록은 계정에 영구 귀속되지 않으며, 분석 목적 외 외부에 공개되지 않습니다.",
  },
  {
    icon: "🩺",
    title: "진료 준비용 참고 리포트",
    desc: "병원 방문 전 증상과 보유 약물을 한 장의 PDF로 정리해 의료진과 빠르게 상담할 수 있습니다.",
  },
];

// [추가] 자주 묻는 질문(FAQ) 데이터
const FAQ_ITEMS = [
  {
    q: "피부 사진 없이 증상만 입력해도 이용할 수 있나요?",
    a: "네, 가능합니다. 사진을 첨부하지 않아도 선택한 발생 부위, 자각 증상, 보유 의약품을 기반으로 식약처 DUR 안전 검증과 FTU 정량 복약 가이드를 받아보실 수 있습니다.",
  },
  {
    q: "연고 도포량 기준인 '1 FTU'는 어느 정도 양인가요?",
    a: "성인 검지 손가락 끝마디 한 줄 길이로 연고를 짰을 때의 양(약 0.5g)을 1 FTU라고 하며, 보통 성인 양손바닥 넓이에 얇게 펴 바르기에 적당한 정량입니다.",
  },
  {
    q: "집에 있는 연고가 여러 개일 때 함께 발라도 되나요?",
    a: "보유 의약품 입력란에 쉼표로 구분해 모두 입력해 주세요. 동일 스테로이드 계열 중복 여부와 1~7등급 강도 차이, 얼굴 등 민감 부위 금기 여부를 자동으로 안내해 드립니다.",
  },
  {
    q: "AI 분석 결과만으로 약을 바꾸거나 중단해도 되나요?",
    a: "아니요. 본 서비스는 환자의 이해와 진료 준비를 돕는 참고용 가이드입니다. 스테로이드 중단·변경이나 최종 진단은 반드시 피부과 전문의 또는 약사와 상담 후 결정해 주세요.",
  },
];

export default function MainWelcomePanel({ onApplySample }) {
  const [guideTab, setGuideTab] = useState("workflow");
  // [추가] FAQ 아코디언 열림 상태
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <>
      <div className="card" style={{ padding: "1.5rem" }}>
        {/* 상단 배지 및 탭 전환 버튼 */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem", marginBottom: "0.9rem" }}>
          <span
            style={{
              background: "#eff6ff",
              color: "#0d6efd",
              fontWeight: 700,
              fontSize: "0.76rem",
              padding: "0.25rem 0.65rem",
              borderRadius: "999px",
              border: "1px solid #bfdbfe",
            }}
          >
            AI 피부 스크리닝 · 복약 도우미
          </span>

          <div style={{ display: "flex", background: "#f1f5f9", padding: "0.22rem", borderRadius: "10px", gap: "0.25rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setGuideTab("workflow")}
              style={{
                border: "none",
                borderRadius: "8px",
                padding: "0.35rem 0.75rem",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
                background: guideTab === "workflow" ? "#ffffff" : "transparent",
                color: guideTab === "workflow" ? "#0a4296" : "#64748b",
                boxShadow: guideTab === "workflow" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              }}
            >
              🚀 시연 · 이용 가이드
            </button>
            <button
              type="button"
              onClick={() => setGuideTab("clinical")}
              style={{
                border: "none",
                borderRadius: "8px",
                padding: "0.35rem 0.75rem",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
                background: guideTab === "clinical" ? "#ffffff" : "transparent",
                color: guideTab === "clinical" ? "#0a4296" : "#64748b",
                boxShadow: guideTab === "clinical" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              }}
            >
              🩺 5대 질환 · 응급 기준
            </button>
            <button
              type="button"
              onClick={() => setGuideTab("routine")}
              style={{
                border: "none",
                borderRadius: "8px",
                padding: "0.35rem 0.75rem",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
                background: guideTab === "routine" ? "#ffffff" : "transparent",
                color: guideTab === "routine" ? "#0a4296" : "#64748b",
                boxShadow: guideTab === "routine" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              }}
            >
              🧴 데일리 스킨 루틴
            </button>
          </div>
        </div>

        {guideTab === "workflow" ? (
          <>
            <h2 style={{ margin: "0 0 0.4rem 0", fontSize: "1.26rem", color: "#0f172a" }}>
              병변 사진을 업로드하고 맞춤형 복약 가이드를 받아보세요
            </h2>
            <p style={{ margin: "0 0 1.1rem 0", fontSize: "0.88rem", color: "#475569", lineHeight: 1.55 }}>
              환부 이미지와 자각 증상, 보유 의약품을 입력하면 시각적 근거(Grad-CAM) 분석부터 식약처 DUR 안전 검증, 정량 도포(FTU) 안내까지 한 번에 생성됩니다.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: "0.75rem", marginBottom: "1.1rem" }}>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "0.9rem" }}>
                <div style={{ fontSize: "1.2rem", marginBottom: "0.25rem" }}>🔬</div>
                <strong style={{ fontSize: "0.88rem", color: "#0a4296", display: "block", marginBottom: "0.2rem" }}>
                  1. AI 사진 분석 (히트맵)
                </strong>
                <div style={{ fontSize: "0.8rem", color: "#475569", lineHeight: 1.45 }}>
                  ResNet50 모델로 5대 피부 질환을 예측하고 Grad-CAM 히트맵으로 근거 부위를 시각화합니다.
                </div>
              </div>

              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "0.9rem" }}>
                <div style={{ fontSize: "1.2rem", marginBottom: "0.25rem" }}>🛡️</div>
                <strong style={{ fontSize: "0.88rem", color: "#0f766e", display: "block", marginBottom: "0.2rem" }}>
                  2. 약물 부작용 · 응급 체크
                </strong>
                <div style={{ fontSize: "0.8rem", color: "#475569", lineHeight: 1.45 }}>
                  부위별 금기 약물, 개인 알레르기·기저질환 교차 검증, 응급 레드플래그를 즉시 탐지합니다.
                </div>
              </div>

              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "0.9rem" }}>
                <div style={{ fontSize: "1.2rem", marginBottom: "0.25rem" }}>💊</div>
                <strong style={{ fontSize: "0.88rem", color: "#b45309", display: "block", marginBottom: "0.2rem" }}>
                  3. 연고 정량 · 진료 준비
                </strong>
                <div style={{ fontSize: "0.8rem", color: "#475569", lineHeight: 1.45 }}>
                  부위별 연고 적정 도포량 계산, 음성 복약 알림, 진료용 PDF 및 보호자 공유를 지원합니다.
                </div>
              </div>
            </div>

            {onApplySample && (
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#1e293b", marginBottom: "0.5rem" }}>
                  🧪 1초 빠른 체험 (예시 증상 자동 입력)
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "0.7rem" }}>
                  {SAMPLE_CASES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => onApplySample(sc.data)}
                      style={{
                        textAlign: "left",
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "12px",
                        padding: "0.8rem 0.95rem",
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          color: sc.badgeColor,
                          background: sc.badgeBg,
                          padding: "0.15rem 0.5rem",
                          borderRadius: "999px",
                          marginBottom: "0.3rem",
                        }}
                      >
                        {sc.badge}
                      </span>
                      <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0f172a", marginBottom: "0.18rem" }}>
                        {sc.title} →
                      </div>
                      <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.4 }}>{sc.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "0.75rem 0.95rem",
                fontSize: "0.82rem",
                color: "#166534",
                lineHeight: 1.5,
              }}
            >
              <strong>📸 촬영 팁:</strong> 밝은 실내 조명 아래에서 병변 중심부가 선명하게 보이도록 촬영해 주세요. 처방전이 있다면 좌측 <strong>[📄 처방전 OCR 자동입력]</strong>으로 약품명을 바로 불러올 수 있습니다.
            </div>
          </>
        ) : guideTab === "routine" ? (
          <>
            <h2 style={{ margin: "0 0 0.4rem 0", fontSize: "1.22rem", color: "#0f172a" }}>
              피부 장벽 회복을 위한 4단계 데일리 스킨 루틴
            </h2>
            <p style={{ margin: "0 0 1rem 0", fontSize: "0.86rem", color: "#475569", lineHeight: 1.5 }}>
              외용제 치료 효과를 극대화하고 스테로이드 반동(리바운드)을 줄이기 위한 표준 세안·보습·도포 타임라인입니다.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "0.7rem", marginBottom: "1rem" }}>
              {DAILY_SKIN_ROUTINES.map((r) => (
                <div
                  key={r.step}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "0.85rem 0.95rem",
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: r.badgeColor,
                      background: r.badgeBg,
                      padding: "0.16rem 0.52rem",
                      borderRadius: "999px",
                      marginBottom: "0.35rem",
                    }}
                  >
                    {r.badge}
                  </span>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0f172a", marginBottom: "0.25rem" }}>
                    {r.step}
                  </div>
                  <div style={{ fontSize: "0.79rem", color: "#475569", lineHeight: 1.48 }}>{r.desc}</div>
                </div>
              ))}
            </div>

            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "0.85rem 0.95rem" }}>
              <strong style={{ fontSize: "0.84rem", color: "#166534", display: "block", marginBottom: "0.45rem" }}>
                🌿 피부염 악화 유발 요인 & 환경 관리 체크
              </strong>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.45rem", fontSize: "0.79rem" }}>
                {AGGRAVATING_FACTORS.map((f) => (
                  <div key={f.title} style={{ background: "#ffffff", borderRadius: "8px", padding: "0.5rem 0.7rem", border: "1px solid #dcfce7" }}>
                    <strong style={{ color: "#14532d", display: "block" }}>{f.title}</strong>
                    <span style={{ color: "#475569" }}>{f.tip}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <h2 style={{ margin: "0 0 0.4rem 0", fontSize: "1.22rem", color: "#0f172a" }}>
              AI 스크리닝 주요 분석 범위 (5대 피부 질환)
            </h2>
            <p style={{ margin: "0 0 1rem 0", fontSize: "0.86rem", color: "#475569", lineHeight: 1.5 }}>
              ResNet50 멀티모달 분류 모델이 임상에서 빈번한 5대 피부 병변의 시각적 패턴과 문진 지표를 종합 분석합니다.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: "0.65rem", marginBottom: "1rem" }}>
              {TARGET_DISEASES.map((item) => (
                <div
                  key={item.name}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "0.75rem 0.85rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.22rem" }}>
                    <strong style={{ fontSize: "0.86rem", color: "#1e293b" }}>{item.name}</strong>
                    <span style={{ fontSize: "0.7rem", color: "#0d6efd", fontWeight: 700 }}>{item.tag}</span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", lineHeight: 1.4 }}>{item.desc}</div>
                </div>
              ))}
            </div>

            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "10px",
                padding: "0.8rem 0.95rem",
                fontSize: "0.82rem",
                color: "#991b1b",
                lineHeight: 1.55,
              }}
            >
              <strong>🚨 즉시 응급실 내원이 필요한 레드플래그 증상:</strong> 38℃ 이상 고열, 전신으로 빠르게 번지는 물집·피부 벗겨짐, 입술·눈 점막 부종, 호흡곤란 또는 극심한 통증(8점 이상) 동반 시 자가 연고 도포를 중단하고 즉시 의료기관을 방문하세요.
            </div>
          </>
        )}
      </div>

      {/* [추가] 신뢰 · 개인정보 안심 배너 카드 */}
      <div className="card" style={{ padding: "1.25rem 1.5rem" }}>
        <div style={{ fontSize: "0.92rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.75rem" }}>
          🛡️ 안심하고 이용하세요 · MediGuide AI 안전 원칙
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: "0.75rem" }}>
          {TRUST_BADGES.map((item) => (
            <div
              key={item.title}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "0.85rem 0.95rem",
              }}
            >
              <div style={{ fontSize: "1.15rem", marginBottom: "0.25rem" }}>{item.icon}</div>
              <strong style={{ fontSize: "0.85rem", color: "#1e293b", display: "block", marginBottom: "0.2rem" }}>
                {item.title}
              </strong>
              <div style={{ fontSize: "0.78rem", color: "#64748b", lineHeight: 1.45 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* [추가] 자주 묻는 질문 (FAQ) 아코디언 카드 */}
      <div className="card" style={{ padding: "1.25rem 1.5rem" }}>
        <div style={{ fontSize: "0.92rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.75rem" }}>
          ❓ 자주 묻는 질문 (FAQ)
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  overflow: "hidden",
                  background: isOpen ? "#f8fafc" : "#ffffff",
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: "none",
                    background: "transparent",
                    padding: "0.78rem 0.95rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                    cursor: "pointer",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                >
                  <span>Q. {item.q}</span>
                  <span style={{ color: "#64748b", fontSize: "0.78rem", flexShrink: 0 }}>
                    {isOpen ? "▲" : "▼"}
                  </span>
                </button>
                {isOpen && (
                  <div
                    style={{
                      padding: "0 0.95rem 0.82rem 0.95rem",
                      fontSize: "0.81rem",
                      color: "#475569",
                      lineHeight: 1.55,
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: "0.65rem",
                    }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}