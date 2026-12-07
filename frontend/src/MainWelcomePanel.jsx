import { useState, useEffect } from "react";

const SKIN_HEALTH_TOPICS = [
  {
    id: "barrier",
    label: "💧 건조·장벽 보습",
    badge: "보습 골든타임 3분",
    summary: "세안·샤워 직후 수분이 증발하기 3분 이내에 세라마이드·판테놀 성분의 무향료 보습제를 충분히 펴 바르면 각질층 손상과 가려움 악화를 줄일 수 있습니다.",
    actionTip: "보습제를 먼저 바른 뒤 15분 정도 흡수시키고 처방 연고를 환부에만 얇게 덧바르세요.",
    cautionTip: "각질이 일어난다고 때를 밀거나 알코올·스크럽 제품을 사용하면 피부 장벽이 더 무너집니다.",
  },
  {
    id: "steroid",
    label: "💊 스테로이드 1~7등급",
    badge: "부위별 흡수율 차이",
    summary: "외용 스테로이드는 1등급(최강)부터 7등급(약함)까지 나뉘며, 얼굴·목·접히는 부위는 팔·다리보다 약물 흡수율이 수배 이상 높아 약한 등급이나 비스테로이드제를 우선 고려합니다.",
    actionTip: "검지 손가락 끝마디 한 줄(1 FTU, 약 0.5g)로 성인 양손바닥 넓이에 얇게 도포하세요.",
    cautionTip: "강한 스테로이드 연고를 얼굴에 임의 도포하거나 2주 이상 연속 연용하지 마세요.",
  },
  {
    id: "urticaria",
    label: "⚡ 급성 두드러기·소양증",
    badge: "긁음 · 2차 감염 예방",
    summary: "히스타민 반응으로 피부가 부풀고 가려울 때는 2세대 경구 항히스타민제(세티리진·에바스틴·펙소페나딘 등)가 졸음을 줄이면서 가려움을 조절하는 데 도움을 줍니다.",
    actionTip: "가려움이 심할 때는 깨끗한 거즈에 찬물이나 식염수를 적셔 5~10분간 냉찜질하세요.",
    cautionTip: "항히스타민제 복용 중에는 음주를 피하고, 다른 감기약·알레르기약과 성분 중복을 확인하세요.",
  },
  {
    id: "burn",
    label: "🩹 화상·상처 초기 대처",
    badge: "스테로이드 도포 금지",
    summary: "열에 의한 경미한 화상이나 물집·진물이 동반된 상처는 초기 냉각과 세균 감염 차단이 최우선이며, 일반 습진용 스테로이드 연고를 바르면 오히려 감염이 악화될 수 있습니다.",
    actionTip: "화상 직후에는 흐르는 시원한 물(15~20°C)로 10~15분간 열감을 식힌 뒤 멸균 거즈로 보호하세요.",
    cautionTip: "물집(수포)을 억지로 터뜨리거나 얼음을 직접 대지 말고, 2도 이상 화상은 즉시 병원을 방문하세요.",
  },
];

const SAMPLE_CASES = [
  {
    id: "dur_steroid",
    badge: "DUR 금기 검증 체험",
    badgeColor: "#b45309",
    badgeBg: "#fef3c7",
    title: "안면부 홍반 + 초강력 스테로이드 연고",
    desc: "얼굴 부위와 1등급 스테로이드(더모베이트) 조합 시 식약처 의약품 안전 경고를 즉시 확인합니다.",
    data: {
      bodyPart: "FACE",
      onsetDuration: "3일 ~ 1주 이내 (아급성)",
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
    badge: "응급 위험 징후 체험",
    badgeColor: "#b91c1c",
    badgeBg: "#fee2e2",
    title: "고열 · 광범위 수포 · 심한 통증",
    desc: "즉시 진료가 필요한 위험 증상 입력 시 최상단 적색 경보 배너 및 주변 응급실 연계를 확인합니다.",
    data: {
      bodyPart: "TRUNK",
      onsetDuration: "오늘 · 1~2일 내 (급성)",
      symptoms: "광범위 수포, 진물, 고열, 심한 화끈거림",
      itchScore: 4,
      painScore: 9,
      medications: "에스로반연고, 타이레놀정500mg",
      userMemo: "어제부터 몸통에 물집이 빠르게 번지고 열이 나며 통증이 심합니다.",
      allergies: ["항생제(페니실린·마크로라이드) 알레르기"],
      conditions: ["DIABETES"],
    },
  },
  {
    id: "steroid_duplicate",
    badge: "스테로이드 중복 · 강도 비교",
    badgeColor: "#1d4ed8",
    badgeBg: "#dbeafe",
    title: "팔 습진 + 1등급·5등급 스테로이드 중복 보유",
    desc: "강도가 다른 외용 스테로이드 2종 동시 입력 시 동일 성분군 중복 경고와 1~7등급 강도 차이를 비교합니다.",
    data: {
      bodyPart: "ARM",
      onsetDuration: "1개월 이상 (만성 · 재발)",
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

const WORKFLOW_STEPS = [
  {
    num: "1",
    color: "#0d6efd",
    bg: "#dbeafe",
    title: "AI 병변 부위 분석",
    sub: "딥러닝 분석 · 의심 부위 하이라이트",
  },
  {
    num: "2",
    color: "#0f766e",
    bg: "#ccfbf1",
    title: "약물 안전 · 응급 체크",
    sub: "부위별 금기·중복·위험 징후 탐지",
  },
  {
    num: "3",
    color: "#b45309",
    bg: "#fef3c7",
    title: "연고 적정량 · 진료 준비",
    sub: "부위별 권장량·음성 알림·가족 공유",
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
    badge: "손가락 한 마디(0.5g) 기준",
    badgeColor: "#b45309",
    badgeBg: "#fef3c7",
    desc: "보습제가 피부에 흡수된 15분 뒤, 처방받은 연고·크림을 부위별 권장량(FTU)만큼 병변에만 얇게 펴 바릅니다. (보습제와 섞어 바르지 않기)",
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

const FAQ_ITEMS = [
  {
    q: "피부 사진 없이 증상만 입력해도 이용할 수 있나요?",
    a: "네, 가능합니다. 사진을 첨부하지 않아도 선택한 발생 부위, 자각 증상, 보유 의약품을 기반으로 식약처 의약품 안전(DUR) 검증과 부위별 연고 적정량 가이드를 받아보실 수 있습니다.",
  },
  {
    q: "연고 권장량 기준인 '1 FTU(손가락 한 마디)'는 어느 정도 양인가요?",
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

export default function MainWelcomePanel({ onApplySample, onUploadClick }) {
  const [guideTab, setGuideTab] = useState("workflow");
  const [openFaq, setOpenFaq] = useState(null);
  const [healthTopicId, setHealthTopicId] = useState("barrier");
  const [now, setNow] = useState(() => new Date());
  const [dailyVisitors, setDailyVisitors] = useState(142);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const savedDate = localStorage.getItem("mg_visitor_date");
      let count = Number(localStorage.getItem("mg_visitor_count")) || 142;

      if (savedDate !== todayKey) {
        count = 128 + (new Date().getDate() % 19);
        localStorage.setItem("mg_visitor_date", todayKey);
      }
      if (!sessionStorage.getItem("mg_session_counted")) {
        count += 1;
        sessionStorage.setItem("mg_session_counted", "1");
      }
      localStorage.setItem("mg_visitor_count", String(count));
      setDailyVisitors(count);
    } catch {
      setDailyVisitors(143);
    }
  }, []);

  const formattedDate = now.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
  const formattedTime = now.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const isClinicOpenHours = (() => {
    const day = now.getDay();
    const hour = now.getHours();
    if (day === 0) return false;
    if (day === 6) return hour >= 9 && hour < 13;
    return hour >= 9 && hour < 18;
  })();
  const activeHealthTopic =
    SKIN_HEALTH_TOPICS.find((t) => t.id === healthTopicId) || SKIN_HEALTH_TOPICS[0];

  const handleQuickUpload = () => {
    if (typeof onUploadClick === "function") {
      onUploadClick();
      return;
    }
    const fileInput =
      document.querySelector('input[type="file"][accept*="image"]') ||
      document.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.scrollIntoView({ behavior: "smooth", block: "center" });
      fileInput.click();
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      <style>{`
        .mg-hero-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          background: linear-gradient(135deg, #0d6efd 0%, #0a4296 100%);
          color: #ffffff;
          border: none;
          border-radius: 10px;
          padding: 0.62rem 1.05rem;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(13, 110, 253, 0.24);
          transition: transform 0.14s ease, box-shadow 0.14s ease;
          white-space: nowrap;
        }
        .mg-hero-cta:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(13, 110, 253, 0.32);
        }
        .mg-sample-btn {
          text-align: left;
          background: #ffffff;
          border: 1.5px solid #dbeafe;
          border-radius: 12px;
          padding: 0.85rem 0.95rem;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
          transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
          word-break: keep-all;
        }
        .mg-sample-btn:hover {
          transform: translateY(-2px);
          border-color: #0d6efd;
          background: #f8fbff;
          box-shadow: 0 8px 18px rgba(13, 110, 253, 0.12);
        }
        .mg-sample-btn:hover .mg-sample-arrow {
          background: #0d6efd;
          color: #ffffff;
        }
        .mg-sample-arrow {
          display: inline-flex;
          align-items: center;
          gap: 0.2rem;
          margin-top: 0.55rem;
          align-self: flex-start;
          font-size: 0.72rem;
          font-weight: 700;
          color: #0d6efd;
          background: #eff6ff;
          padding: 0.2rem 0.55rem;
          border-radius: 999px;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        @media (max-width: 860px) {
          .mg-subtab-group {
            width: 100%;
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 0.2rem !important;
          }
          .mg-subtab-group button {
            min-width: 0;
            padding: 0.42rem 0.15rem !important;
            font-size: 0.68rem !important;
            letter-spacing: -0.03em;
            text-align: center;
            white-space: normal;
            word-break: keep-all;
            line-height: 1.25;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }
      `}</style>

      <div className="card m-sec-guide" style={{ padding: "1.4rem" }}>
        {/* 상단 배지 및 탭 전환 버튼 */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.6rem",
            marginBottom: "0.95rem",
          }}
        >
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

          <div
            className="mg-subtab-group"
            style={{
              display: "flex",
              background: "#f1f5f9",
              padding: "0.22rem",
              borderRadius: "10px",
              gap: "0.25rem",
              flexWrap: "wrap",
            }}
          >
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
            {/* 0. 실시간 날짜 · 시계 · 일일 방문자 현황 바 */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.45rem",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "0.52rem 0.85rem",
                marginBottom: "0.85rem",
                fontSize: "0.76rem",
                color: "#334155",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <strong style={{ color: "#0f172a" }}>📅 {formattedDate}</strong>
                <span
                  style={{
                    fontVariantNumeric: "tabular-nums",
                    fontWeight: 800,
                    color: "#0d6efd",
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    padding: "0.12rem 0.5rem",
                    borderRadius: "6px",
                  }}
                >
                  🕒 {formattedTime}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontWeight: 700,
                    color: isClinicOpenHours ? "#15803d" : "#b45309",
                    background: isClinicOpenHours ? "#dcfce7" : "#fef3c7",
                    padding: "0.14rem 0.52rem",
                    borderRadius: "999px",
                    fontSize: "0.71rem",
                  }}
                >
                  {isClinicOpenHours ? "🏥 일반 외래 진료 시간대" : "🌙 야간·주말 휴일지킴이약국 참고"}
                </span>
                <span
               style={{
                 fontWeight: 700,
                 color: "#0a4296",
                 background: "#eff6ff",
                 border: "1px solid #bfdbfe",
                 padding: "0.14rem 0.52rem",
                 borderRadius: "999px",
                 fontSize: "0.71rem",
               }}
             >
               💊 식약처 DUR · 15종 외용제 DB 연동
             </span>
              </div>
            </div>

            {/* 1. 상단 히어로 배너 */}
            <div
              style={{
                background: "linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)",
                border: "1px solid #dbeafe",
                borderRadius: "14px",
                padding: "1.2rem 1.25rem",
                marginBottom: "0.95rem",
                wordBreak: "keep-all",
              }}
            >
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginBottom: "0.55rem" }}>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: "#1e40af",
                    background: "#ffffff",
                    border: "1px solid #bfdbfe",
                    padding: "0.14rem 0.55rem",
                    borderRadius: "999px",
                  }}
                >
                  AI 병변 부위 시각화 (Grad-CAM)
                </span>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: "#0f766e",
                    background: "#ffffff",
                    border: "1px solid #99f6e4",
                    padding: "0.14rem 0.55rem",
                    borderRadius: "999px",
                  }}
                >
                  식약처 의약품 안전 검증 · 연고 적정량
                </span>
              </div>

              <h2 style={{ margin: "0 0 0.4rem 0", fontSize: "1.22rem", color: "#0f172a", lineHeight: 1.38 }}>
                병변 사진 한 장으로 AI 피부 스크리닝부터 안전한 복약 가이드까지
              </h2>
              <p style={{ margin: "0 0 0.9rem 0", fontSize: "0.85rem", color: "#475569", lineHeight: 1.55 }}>
                환부 이미지와 증상·보유 약물을 입력하면 AI 근거 시각화와 부위별 금기 약물 검증, 적정 연고 도포량을 한 번에 안내합니다.
              </p>

              <button type="button" className="mg-hero-cta" onClick={handleQuickUpload}>
                <span>📸 병변 사진 바로 올리기</span>
              </button>
            </div>

            {/* 2. 가로형 압축 스텝 바 */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: "0.55rem",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "11px",
                padding: "0.65rem 0.85rem",
                marginBottom: "1.05rem",
              }}
            >
              {WORKFLOW_STEPS.map((st) => (
                <div key={st.num} style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                  <span
                    style={{
                      width: "22px",
                      height: "22px",
                      borderRadius: "999px",
                      background: st.bg,
                      color: st.color,
                      fontSize: "0.75rem",
                      fontWeight: 800,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {st.num}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "0.81rem", fontWeight: 700, color: "#1e293b", lineHeight: 1.25 }}>
                      {st.title}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#64748b", lineHeight: 1.3 }}>
                      {st.sub}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 3. 강조된 인터랙티브 1초 빠른 체험 카드 */}
            {onApplySample && (
              <div style={{ marginBottom: "0.9rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                    marginBottom: "0.5rem",
                  }}
                >
                  <span style={{ fontSize: "0.85rem", fontWeight: 800, color: "#0f172a" }}>
                    🧪 1초 빠른 체험 (클릭 시 증상·약물 자동 입력)
                  </span>
                  <span style={{ fontSize: "0.73rem", color: "#64748b" }}>
                    사진 없이도 시연 가능
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(225px, 1fr))", gap: "0.7rem" }}>
                  {SAMPLE_CASES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      className="mg-sample-btn"
                      onClick={() => onApplySample({ ...sc.data, title: sc.title })}
                    >
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            color: sc.badgeColor,
                            background: sc.badgeBg,
                            padding: "0.15rem 0.5rem",
                            borderRadius: "999px",
                            marginBottom: "0.35rem",
                          }}
                        >
                          {sc.badge}
                        </span>
                        <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0f172a", marginBottom: "0.22rem", lineHeight: 1.35 }}>
                          {sc.title}
                        </div>
                        <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.4 }}>
                          {sc.desc}
                        </div>
                      </div>

                      <span className="mg-sample-arrow">바로 체험하기 ↗</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. 카테고리별 피부 · 복약 건강 정보 카드 */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "0.9rem 1rem",
                marginBottom: "0.85rem",
                wordBreak: "keep-all",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.55rem" }}>
                <span style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0f172a" }}>
                  📚 주제별 피부 · 복약 핵심 가이드
                </span>
                <span style={{ fontSize: "0.71rem", fontWeight: 700, color: "#0369a1", background: "#e0f2fe", padding: "0.14rem 0.5rem", borderRadius: "999px" }}>
                  {activeHealthTopic.badge}
                </span>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.65rem" }}>
                {SKIN_HEALTH_TOPICS.map((topic) => {
                  const active = topic.id === healthTopicId;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setHealthTopicId(topic.id)}
                      style={{
                        border: active ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                        background: active ? "#0d6efd" : "#ffffff",
                        color: active ? "#ffffff" : "#475569",
                        borderRadius: "999px",
                        padding: "0.24rem 0.62rem",
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0.75rem 0.85rem", fontSize: "0.79rem", lineHeight: 1.5 }}>
                <p style={{ margin: "0 0 0.45rem 0", color: "#1e293b" }}>{activeHealthTopic.summary}</p>
                <div style={{ color: "#166534", background: "#f0fdf4", padding: "0.35rem 0.55rem", borderRadius: "7px", marginBottom: "0.32rem" }}>
                  <strong>✅ 권장 수칙:</strong> {activeHealthTopic.actionTip}
                </div>
                <div style={{ color: "#991b1b", background: "#fef2f2", padding: "0.35rem 0.55rem", borderRadius: "7px" }}>
                  <strong>⚠️ 주의 사항:</strong> {activeHealthTopic.cautionTip}
                </div>
              </div>
            </div>

            {/* 5. 컴팩트 인라인 촬영 팁 */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "9px",
                padding: "0.55rem 0.8rem",
                fontSize: "0.78rem",
                color: "#166534",
                lineHeight: 1.4,
                wordBreak: "keep-all",
              }}
            >
              <span style={{ flexShrink: 0 }}>📸</span>
              <span>
                <strong>촬영 팁:</strong> 밝은 실내 조명에서 초점을 맞춰 촬영하고, 처방전은{" "}
                <strong>[📷 처방전 OCR 자동입력]</strong>으로 바로 불러오세요.
              </span>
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
              AI 시각 분석 모델이 일상에서 흔히 나타나는 5대 피부 질환의 병변 특징과 자각 증상을 종합해 1차 참고 정보를 제공합니다.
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
              <strong>🚨 즉시 응급실 내원이 필요한 위험(레드플래그) 증상:</strong> 38℃ 이상 고열, 전신으로 빠르게 번지는 물집·피부 벗겨짐, 입술·눈 점막 부종, 호흡곤란 또는 극심한 통증(8점 이상) 동반 시 자가 연고 도포를 중단하고 즉시 의료기관을 방문하세요.
            </div>
          </>
        )}
      </div>

      {/* 자주 묻는 질문 (FAQ) 아코디언 카드 */}
      <div className="card m-sec-safety" style={{ padding: "1.25rem 1.5rem" }}>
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
                    wordBreak: "keep-all",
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
                      wordBreak: "keep-all",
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

      {/* 하단 좌우 높이 균형용 응급 · 전문 진료 안내 카드 */}
      <div
        className="card m-sec-safety"
        style={{
          padding: "1.05rem 1.35rem",
          background: "linear-gradient(135deg, #fff5f5 0%, #ffffff 100%)",
          border: "1px solid #fecaca",
          wordBreak: "keep-all",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.4rem" }}>
          <strong style={{ fontSize: "0.88rem", color: "#991b1b" }}>
            🚨 응급 증상 발생 시 즉시 전문 진료를 받으세요
          </strong>
          <span
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "#b91c1c",
              background: "#fee2e2",
              padding: "0.18rem 0.55rem",
              borderRadius: "999px",
            }}
          >
            응급 전화 119 · 보건복지콜 129
          </span>
        </div>
        <p style={{ margin: 0, fontSize: "0.79rem", color: "#7f1d1d", lineHeight: 1.5 }}>
          고열, 급속히 번지는 물집·피부 벗겨짐, 눈·입술 부종, 호흡곤란이 동반되면 자가 연고 사용을 멈추고 가까운 응급실이나 피부과 전문의를 방문해 주세요.
        </p>
      </div>
    </>
  );
}