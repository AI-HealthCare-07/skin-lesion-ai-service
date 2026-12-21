import { useState, useEffect } from "react";

const SKIN_HEALTH_TOPICS = [
  {
    id: "barrier",
    label: "💧 건조·장벽 보습",
    badge: "보습 골든타임 3분",
    keyMetrics: [
      "⏱️ 보습 골든타임: 세안 후 3분 이내",
      "🧴 연고 간격: 보습 15분 후 도포",
      "🧪 권장 성분: 세라마이드 · 판테놀",
    ],
    summary:
      "세안·샤워 직후 수분이 증발하기 3분 이내에 세라마이드·판테놀 성분의 무향료 보습제를 충분히 펴 바르면 각질층 손상과 가려움 악화를 줄일 수 있습니다.",
    actionTip: "보습제를 먼저 바른 뒤 15분 정도 흡수시키고 처방 연고를 환부에만 얇게 덧바르세요.",
    cautionTip: "각질이 일어난다고 때를 밀거나 알코올·스크럽 제품을 사용하면 피부 장벽이 더 무너집니다.",
    ctaLabel: "🧴 4단계 데일리 스킨 루틴 보기 →",
    ctaType: "routine",
  },
  {
    id: "steroid",
    label: "💊 스테로이드 1~7등급",
    badge: "부위별 흡수율 차이",
    keyMetrics: [
      "😊 얼굴·민감부위: 6~7등급 약한 강도",
      "📅 연속 사용 한도: 최대 2주 이내",
      "📏 1 FTU 기준: 검지 한 마디 (약 0.5g)",
    ],
    summary:
      "외용 스테로이드는 1등급(최강)부터 7등급(약함)까지 나뉘며, 얼굴·목·접히는 부위는 팔·다리보다 약물 흡수율이 수배 이상 높아 약한 등급이나 비스테로이드제를 우선 고려합니다.",
    actionTip: "검지 손가락 끝마디 한 줄(1 FTU, 약 0.5g)로 성인 양손바닥 넓이에 얇게 도포하세요.",
    cautionTip: "강한 스테로이드 연고를 얼굴에 임의 도포하거나 2주 이상 연속 연용하지 마세요.",
    ctaLabel: "💊 27종 백과사전에서 등급별 연고 비교하기 →",
    ctaType: "drugs",
  },
  {
    id: "urticaria",
    label: "⚡ 급성 두드러기·소양증",
    badge: "긁음 · 2차 감염 예방",
    keyMetrics: [
      "❄️ 냉찜질 권장: 1회 5~10분 이내",
      "💊 2세대 항히스타민: 졸음 부담 완화",
      "🚫 병용 주의: 감기약·알레르기약 중복",
    ],
    summary:
      "히스타민 반응으로 피부가 부풀고 가려울 때는 2세대 경구 항히스타민제(세티리진·에바스틴·펙소페나딘 등)가 졸음을 줄이면서 가려움을 조절하는 데 도움을 줍니다.",
    actionTip: "가려움이 심할 때는 깨끗한 거즈에 찬물이나 식염수를 적셔 5~10분간 냉찜질하세요.",
    cautionTip: "항히스타민제 복용 중에는 음주를 피하고, 다른 감기약·알레르기약과 성분 중복을 확인하세요.",
    ctaLabel: "⏰ 복약 · 도포 알림 스케줄러 열기 →",
    ctaType: "scheduler",
  },
  {
    id: "burn",
    label: "🩹 화상·상처 초기 대처",
    badge: "스테로이드 도포 금지",
    keyMetrics: [
      "🚿 초기 냉각: 15~20°C 흐르는 물 10~15분",
      "🚫 스테로이드 금기: 화상·물집·진물 부위",
      "🏥 응급 기준: 통증 8점 이상 · 광범위 수포",
    ],
    summary:
      "열에 의한 경미한 화상이나 물집·진물이 동반된 상처는 초기 냉각과 세균 감염 차단이 최우선이며, 일반 습진용 스테로이드 연고를 바르면 오히려 감염이 악화될 수 있습니다.",
    actionTip: "화상 직후에는 흐르는 시원한 물(15~20°C)로 10~15분간 열감을 식힌 뒤 멸균 거즈로 보호하세요.",
    cautionTip: "물집(수포)을 억지로 터뜨리거나 얼음을 직접 대지 말고, 2도 이상 화상은 즉시 병원을 방문하세요.",
    ctaLabel: "🚨 응급 위험 징후 문진 바로 체험하기 →",
    ctaType: "emergency",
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
    badgeColor: "#0f766e",
    badgeBg: "#ccfbf1",
    title: "팔 습진 + 1·5등급 스테로이드 중복",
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
    color: "#0284c7",
    bg: "#e0f2fe",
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
    sub: "부위별 권장량·복약 알림·가족 공유",
  },
];

const TARGET_DISEASES = [
  { name: "지루성 피부염", tag: "피지·각질", desc: "두피·안면부 홍반과 노란 인설이 동반되는 만성 염증성 질환" },
  { name: "아토피 피부염", tag: "만성·소양", desc: "극심한 가려움과 건조감, 반복 긁음으로 인한 태선화 병변" },
  { name: "접촉성 피부염", tag: "자극·알레르기", desc: "외부 자극 물질 노출 부위에 나타나는 국소 발진·수포" },
  { name: "건선", tag: "은백색 인설", desc: "경계가 뚜렷한 붉은 판 위에 두꺼운 은백색 각질이 쌓이는 병변" },
  { name: "표재성 진균 감염", tag: "백선·칸디다", desc: "고리 모양으로 경계가 확장되거나 습윤 부위에 생기는 진균 병변" },
];

const RED_FLAG_SIGNS = [
  { icon: "🌡️", title: "38℃ 이상 고열·오한", desc: "전신 감염 또는 중증 약물 반응 의심" },
  { icon: "🫧", title: "급속히 번지는 수포·박리", desc: "광범위 화상·수포성 질환 감별 필요" },
  { icon: "👄", title: "눈·입술 점막 부종·호흡곤란", desc: "즉각적인 응급 처치가 필요한 징후" },
  { icon: "⚡", title: "극심한 통증 (8점 이상)", desc: "대상포진·2차 세균 감염 우선 진료" },
];

const DAILY_SKIN_ROUTINES = [
  {
    step: "STEP 1 · 세안 (미온수 32~34°C)",
    badge: "자극 최소화",
    badgeColor: "#0284c7",
    badgeBg: "#e0f2fe",
    desc: "뜨거운 물은 피부 지질막을 손상시킵니다. pH 5.5 약산성 클렌저로 1분 이내 부드럽게 세안하고 수건으로 톡톡 두드려 물기를 제거하세요.",
  },
  {
    step: "STEP 2 · 보습 골든타임 (세안 후 3분 이내)",
    badge: "장벽 보호 핵심",
    badgeColor: "#0f766e",
    badgeBg: "#ccfbf1",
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

const SAFETY_PRINCIPLES = [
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

const FAQ_ITEMS = [
  {
    tag: "이용 방법",
    q: "피부 사진 없이 증상만 입력해도 이용할 수 있나요?",
    a: "네, 가능합니다. 사진을 첨부하지 않아도 선택한 발생 부위, 자각 증상, 보유 의약품을 기반으로 식약처 의약품 안전(DUR) 검증과 부위별 연고 적정량 가이드를 받아보실 수 있습니다.",
  },
  {
    tag: "정량 기준",
    q: "연고 권장량 기준인 '1 FTU(손가락 한 마디)'는 어느 정도 양인가요?",
    a: "성인 검지 손가락 끝마디 한 줄 길이로 연고를 짰을 때의 양(약 0.5g)을 1 FTU라고 하며, 보통 성인 양손바닥 넓이에 얇게 펴 바르기에 적당한 정량입니다.",
  },
  {
    tag: "병용 주의",
    q: "집에 있는 연고가 여러 개일 때 함께 발라도 되나요?",
    a: "보유 의약품 입력란에 쉼표로 구분해 모두 입력해 주세요. 동일 스테로이드 계열 중복 여부와 1~7등급 강도 차이, 얼굴 등 민감 부위 금기 여부를 자동으로 안내해 드립니다.",
  },
  {
    tag: "참고 범위",
    q: "AI 분석 결과만으로 약을 바꾸거나 중단해도 되나요?",
    a: "아니요. 본 서비스는 환자의 이해와 진료 준비를 돕는 참고용 가이드입니다. 스테로이드 중단·변경이나 최종 진단은 반드시 피부과 전문의 또는 약사와 상담 후 결정해 주세요.",
  },
];

export default function MainWelcomePanel({
  onApplySample,
  onUploadClick,
  onOpenDrugsTab,
  onOpenScheduler,
}) {
  const [guideTab, setGuideTab] = useState("workflow");
  const [openFaq, setOpenFaq] = useState(null);
  const [healthTopicId, setHealthTopicId] = useState("barrier");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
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

  const handleTopicCta = (ctaType) => {
    if (ctaType === "drugs" && typeof onOpenDrugsTab === "function") {
      onOpenDrugsTab();
      return;
    }
    if (ctaType === "scheduler" && typeof onOpenScheduler === "function") {
      onOpenScheduler();
      return;
    }
    if (ctaType === "routine") {
      setGuideTab("routine");
      return;
    }
    if (ctaType === "emergency" && typeof onApplySample === "function") {
      const emergencyCase = SAMPLE_CASES.find((s) => s.id === "emergency_flag") || SAMPLE_CASES[1];
      onApplySample({ ...emergencyCase.data, title: emergencyCase.title });
    }
  };

  return (
    <>
      <style>{`
        .mg-hero-banner {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #0b1f3a 0%, #0a3c6b 52%, #0d6b68 100%);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 16px;
          padding: 1.55rem 1.6rem;
          margin-bottom: 1rem;
          color: #ffffff;
          box-shadow: 0 12px 30px rgba(11, 31, 58, 0.18);
          word-break: keep-all;
        }
        .mg-hero-banner::before {
          content: "";
          position: absolute;
          top: -45%;
          right: -12%;
          width: 280px;
          height: 280px;
          background: radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, transparent 70%);
          pointer-events: none;
        }
        .mg-hero-grid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(190px, 0.85fr);
          gap: 1.35rem;
          align-items: center;
        }
        .mg-hero-visual {
          width: 100%;
          border-radius: 16px;
          overflow: hidden;
          -webkit-mask-image: radial-gradient(ellipse 84% 84% at 50% 50%, #000 58%, transparent 100%);
          mask-image: radial-gradient(ellipse 84% 84% at 50% 50%, #000 58%, transparent 100%);
        }
        .mg-hero-visual img {
          width: 100%;
          height: auto;
          display: block;
          object-fit: cover;
          transform: scale(1.08);
          transition: transform 0.35s ease;
        }
        .mg-hero-banner:hover .mg-hero-visual img {
          transform: scale(1.12);
        }
        .mg-hero-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          background: linear-gradient(135deg, #38bdf8 0%, #2dd4bf 100%);
          color: #082f49;
          border: none;
          border-radius: 10px;
          padding: 0.68rem 1.18rem;
          font-size: 0.86rem;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(45, 212, 191, 0.28);
          transition: transform 0.15s ease, box-shadow 0.16s ease, filter 0.16s ease;
          white-space: nowrap;
        }
        .mg-hero-cta:hover {
          transform: translateY(-2px);
          filter: brightness(1.05);
          box-shadow: 0 10px 22px rgba(45, 212, 191, 0.38);
        }
        @media (max-width: 760px) {
          .mg-hero-banner {
            padding: 1.25rem 1.1rem;
          }
          .mg-hero-grid {
            grid-template-columns: 1fr;
            text-align: center;
          }
          .mg-hero-left {
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .mg-hero-visual {
            max-width: 280px;
            margin: 0 auto;
          }
        }

        .mg-subtab-btn {
          border-radius: 9px;
          padding: 0.42rem 0.92rem;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .mg-subtab-btn:hover {
          color: #0f766e !important;
          transform: translateY(-1px);
        }

        .mg-sample-btn {
          text-align: left;
          background: #ffffff;
          border: 1.5px solid #ccfbf1;
          border-radius: 12px;
          padding: 0.92rem 0.95rem 0.85rem 0.95rem;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.16s ease, background-color 0.15s ease;
          word-break: keep-all;
        }
        .mg-sample-btn:hover {
          transform: translateY(-2px);
          border-color: #0f766e;
          background: linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%);
          box-shadow: 0 8px 20px rgba(15, 118, 110, 0.14) !important;
        }
        .mg-sample-btn:hover .mg-sample-arrow {
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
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
          color: #0f766e;
          background: #f0fdfa;
          border: 1px solid #99f6e4;
          padding: 0.22rem 0.58rem;
          border-radius: 999px;
          transition: background 0.15s ease, color 0.15s ease;
        }

        .mg-topic-chip {
          border-radius: 999px;
          padding: 0.28rem 0.68rem;
          font-size: 0.74rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.14s ease, box-shadow 0.15s ease, border-color 0.15s ease, background 0.15s ease;
        }
        .mg-topic-chip:hover {
          transform: translateY(-1px);
          border-color: #5eead4 !important;
          box-shadow: 0 3px 10px rgba(15, 118, 110, 0.12);
        }

        .mg-welcome-cta-btn {
          border: 1px solid #99f6e4;
          background: #f0fdfa;
          color: #0f766e;
          border-radius: 9px;
          padding: 0.36rem 0.78rem;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: transform 0.14s ease, background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
        }
        .mg-welcome-cta-btn:hover {
          transform: translateY(-1.5px);
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          border-color: transparent;
          box-shadow: 0 5px 14px rgba(15, 118, 110, 0.22);
        }

        .mg-disease-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.68rem;
          margin-bottom: 1rem;
        }
        .mg-disease-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-top: 3px solid #0f766e;
          border-radius: 12px;
          padding: 0.88rem 0.95rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.16s ease;
        }
        .mg-disease-card:hover {
          transform: translateY(-2px);
          border-color: #5eead4;
          box-shadow: 0 8px 18px rgba(15, 118, 110, 0.11);
        }

        .mg-routine-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.72rem;
          margin-bottom: 1rem;
        }
        .mg-routine-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 0.92rem 1rem;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          transition: transform 0.15s ease, box-shadow 0.16s ease, border-color 0.15s ease;
        }
        .mg-routine-card:hover {
          transform: translateY(-2px);
          border-color: #99f6e4;
          box-shadow: 0 8px 18px rgba(15, 118, 110, 0.1);
        }

        .mg-factor-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.52rem;
          font-size: 0.79rem;
        }

        .mg-safety-card {
          background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 0.8rem 0.9rem;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.02);
          transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.16s ease;
        }
        .mg-safety-card:hover {
          transform: translateY(-2px);
          border-color: #5eead4;
          box-shadow: 0 8px 18px rgba(15, 118, 110, 0.1);
        }

        .mg-faq-card {
          border-radius: 11px;
          overflow: hidden;
          transition: transform 0.14s ease, border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
        }
        .mg-faq-card:hover {
          border-color: #5eead4 !important;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.08);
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
          .mg-disease-grid,
          .mg-routine-grid,
          .mg-factor-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* 최상단 응급 · 전문 진료 안내 배너 */}
      {guideTab !== "clinical" && (
        <div
          className="card m-sec-safety"
          style={{
            padding: "0.82rem 1.15rem",
            marginBottom: "0.95rem",
            background: "linear-gradient(135deg, #fff5f5 0%, #ffffff 100%)",
            border: "1px solid #fecaca",
            borderLeft: "4px solid #dc2626",
            wordBreak: "keep-all",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.3rem" }}>
            <strong style={{ fontSize: "0.85rem", color: "#991b1b" }}>
              🚨 응급 증상 발생 시 즉시 전문 진료를 받으세요
            </strong>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                color: "#b91c1c",
                background: "#fee2e2",
                border: "1px solid #fecaca",
                padding: "0.14rem 0.54rem",
                borderRadius: "999px",
              }}
            >
              응급 전화 119 · 보건복지콜 129
            </span>
          </div>
          <p style={{ margin: "0 0 0.48rem 0", fontSize: "0.76rem", color: "#7f1d1d", lineHeight: 1.45 }}>
            고열, 급속히 번지는 물집·피부 벗겨짐, 눈·입술 부종, 호흡곤란이 동반되면 자가 연고 사용을 멈추고 가까운 응급실이나 피부과 전문의를 방문해 주세요.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.42rem", fontSize: "0.72rem" }}>
            <div style={{ background: "#ffffff", border: "1px solid #fecaca", borderRadius: "8px", padding: "0.34rem 0.58rem", color: "#991b1b" }}>
              <strong>1. 도포 즉시 중단</strong> <span style={{ color: "#7f1d1d" }}>· 스테로이드·자극 연고 중단</span>
            </div>
            <div style={{ background: "#ffffff", border: "1px solid #fecaca", borderRadius: "8px", padding: "0.34rem 0.58rem", color: "#991b1b" }}>
              <strong>2. 환부 보호 유지</strong> <span style={{ color: "#7f1d1d" }}>· 수포 터뜨리지 않고 거즈 보호</span>
            </div>
            <div style={{ background: "#ffffff", border: "1px solid #fecaca", borderRadius: "8px", padding: "0.34rem 0.58rem", color: "#991b1b" }}>
              <strong>3. 복약 내역 지참</strong> <span style={{ color: "#7f1d1d" }}>· 사용 중인 연고·처방전 지참</span>
            </div>
          </div>
        </div>
      )}

      <div className="card m-sec-guide" style={{ padding: "1.35rem", wordBreak: "keep-all" }}>
        {/* 상단 통합 상태 · 탭 전환 바 */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.68rem",
            marginBottom: "1rem",
            paddingBottom: "0.85rem",
            borderBottom: "1px solid #f1f5f9",
          }}
        >
          {/* 1줄: 실시간 상태 · 진료 시간대 정보 바 */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.45rem",
              fontSize: "0.74rem",
            }}
          >
            <span
              style={{
                background: "#f0fdfa",
                color: "#0f766e",
                fontWeight: 800,
                padding: "0.24rem 0.68rem",
                borderRadius: "999px",
                border: "1px solid #99f6e4",
              }}
            >
              ✨ AI 피부 스크리닝 · 복약 도우미
            </span>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                padding: "0.2rem 0.64rem",
                borderRadius: "999px",
                color: "#334155",
              }}
            >
              <span style={{ fontWeight: 700 }}>📅 {formattedDate}</span>
              <span style={{ color: "#cbd5e1" }}>|</span>
              <span
                style={{
                  fontVariantNumeric: "tabular-nums",
                  fontWeight: 800,
                  color: "#0f766e",
                }}
              >
                🕒 {formattedTime}
              </span>
            </div>

            <span
              style={{
                fontWeight: 700,
                color: isClinicOpenHours ? "#0f766e" : "#b45309",
                background: isClinicOpenHours ? "#ccfbf1" : "#fef3c7",
                border: isClinicOpenHours ? "1px solid #5eead4" : "1px solid #fde68a",
                padding: "0.22rem 0.64rem",
                borderRadius: "999px",
                fontSize: "0.72rem",
              }}
            >
              {isClinicOpenHours ? "🏥 일반 외래 진료 시간대" : "🌙 야간·주말 휴일지킴이약국 참고"}
            </span>
          </div>

          {/* 2줄: 중앙 정렬 가이드 전환 탭 */}
          <div
            className="mg-subtab-group"
            style={{
              display: "inline-flex",
              justifyContent: "center",
              alignItems: "center",
              background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
              border: "1px solid #ccfbf1",
              padding: "0.26rem",
              borderRadius: "12px",
              gap: "0.28rem",
              boxShadow: "inset 0 1px 2px rgba(15, 23, 42, 0.03)",
            }}
          >
            <button
              type="button"
              className="mg-subtab-btn"
              onClick={() => setGuideTab("workflow")}
              style={{
                border: guideTab === "workflow" ? "1px solid #5eead4" : "1px solid transparent",
                background: guideTab === "workflow" ? "#ffffff" : "transparent",
                color: guideTab === "workflow" ? "#0f766e" : "#64748b",
                boxShadow: guideTab === "workflow" ? "0 2px 8px rgba(15, 118, 110, 0.12)" : "none",
              }}
            >
              🚀 시연 · 이용 가이드
            </button>
            <button
              type="button"
              className="mg-subtab-btn"
              onClick={() => setGuideTab("clinical")}
              style={{
                border: guideTab === "clinical" ? "1px solid #5eead4" : "1px solid transparent",
                background: guideTab === "clinical" ? "#ffffff" : "transparent",
                color: guideTab === "clinical" ? "#0f766e" : "#64748b",
                boxShadow: guideTab === "clinical" ? "0 2px 8px rgba(15, 118, 110, 0.12)" : "none",
              }}
            >
              🩺 5대 질환 · 응급 기준
            </button>
            <button
              type="button"
              className="mg-subtab-btn"
              onClick={() => setGuideTab("routine")}
              style={{
                border: guideTab === "routine" ? "1px solid #5eead4" : "1px solid transparent",
                background: guideTab === "routine" ? "#ffffff" : "transparent",
                color: guideTab === "routine" ? "#0f766e" : "#64748b",
                boxShadow: guideTab === "routine" ? "0 2px 8px rgba(15, 118, 110, 0.12)" : "none",
              }}
            >
              🧴 데일리 스킨 루틴
            </button>
          </div>
        </div>

        {guideTab === "workflow" ? (
          <>
            {/* 1. 상단 히어로 배너 */}
            <div className="mg-hero-banner">
              <div className="mg-hero-grid">
                <div className="mg-hero-left">
                  <div
                    style={{
                      display: "flex",
                      gap: "0.38rem",
                      flexWrap: "wrap",
                      marginBottom: "0.7rem",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        color: "#7dd3fc",
                        background: "rgba(255, 255, 255, 0.12)",
                        border: "1px solid rgba(125, 211, 252, 0.35)",
                        padding: "0.16rem 0.58rem",
                        borderRadius: "999px",
                      }}
                    >
                      AI 병변 시각화 (Grad-CAM)
                    </span>
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        color: "#5eead4",
                        background: "rgba(255, 255, 255, 0.12)",
                        border: "1px solid rgba(94, 234, 212, 0.35)",
                        padding: "0.16rem 0.58rem",
                        borderRadius: "999px",
                      }}
                    >
                      식약처 DUR 검증 · FTU 정량
                    </span>
                  </div>

                  <h2
                    style={{
                      margin: "0 0 0.55rem 0",
                      fontSize: "1.32rem",
                      fontWeight: 800,
                      color: "#ffffff",
                      lineHeight: 1.38,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    병변 사진 한 장으로{" "}
                    <span style={{ color: "#5eead4" }}>AI 피부 스크리닝</span>부터
                    <br />
                    안전한 복약 가이드까지
                  </h2>

                  <p
                    style={{
                      margin: "0 0 1.05rem 0",
                      fontSize: "0.84rem",
                      color: "rgba(226, 232, 240, 0.92)",
                      lineHeight: 1.58,
                    }}
                  >
                    환부 이미지와 증상·보유 약물을 입력하면 AI 근거 시각화와 부위별 금기 약물 검증, 적정 연고 도포량을 한 번에 안내합니다.
                  </p>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
                    <button type="button" className="mg-hero-cta" onClick={handleQuickUpload}>
                      <span>📸 병변 사진 바로 올리기</span>
                    </button>
                    <span style={{ fontSize: "0.73rem", color: "rgba(203, 213, 225, 0.88)" }}>
                      사진 없이 문진만으로도 즉시 체험
                    </span>
                  </div>
                </div>

                <div className="mg-hero-visual">
                  <img
                    src="/hero-mediguide.png"
                    alt="MediGuide AI 피부 스크리닝 및 복약 안전 그래픽"
                  />
                </div>
              </div>
            </div>

            {/* 2. 가로형 압축 스텝 바 */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: "0.55rem",
                background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                border: "1px solid #ccfbf1",
                borderRadius: "12px",
                padding: "0.7rem 0.88rem",
                marginBottom: "1.05rem",
              }}
            >
              {WORKFLOW_STEPS.map((st) => (
                <div key={st.num} style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                  <span
                    style={{
                      width: "23px",
                      height: "23px",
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
              <div style={{ marginBottom: "1.05rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                    marginBottom: "0.55rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <span
                      style={{
                        width: "4px",
                        height: "15px",
                        borderRadius: "999px",
                        background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                        display: "inline-block",
                      }}
                    />
                    <span style={{ fontSize: "0.86rem", fontWeight: 800, color: "#0f172a" }}>
                      🧪 1초 빠른 체험 (클릭 시 증상·약물 자동 입력)
                    </span>
                  </div>
                  <span style={{ fontSize: "0.73rem", color: "#64748b" }}>
                    사진 없이도 시연 가능
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(225px, 1fr))", gap: "0.72rem" }}>
                  {SAMPLE_CASES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      className="mg-sample-btn"
                      style={{
                        boxShadow: `inset 0 3px 0 0 ${sc.badgeColor}, 0 2px 8px rgba(15, 23, 42, 0.03)`,
                      }}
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
                            padding: "0.16rem 0.52rem",
                            borderRadius: "999px",
                            marginBottom: "0.38rem",
                          }}
                        >
                          {sc.badge}
                        </span>
                        <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0f172a", marginBottom: "0.24rem", lineHeight: 1.35 }}>
                          {sc.title}
                        </div>
                        <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.42 }}>
                          {sc.desc}
                        </div>
                      </div>

                      <span className="mg-sample-arrow">바로 체험하기 ↗</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. 업그레이드된 주제별 피부 · 복약 핵심 가이드 카드 */}
            <div
              style={{
                background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                border: "1px solid #ccfbf1",
                borderRadius: "13px",
                padding: "1rem 1.08rem",
                wordBreak: "keep-all",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.58rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <span
                    style={{
                      width: "4px",
                      height: "15px",
                      borderRadius: "999px",
                      background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                      display: "inline-block",
                    }}
                  />
                  <span style={{ fontSize: "0.86rem", fontWeight: 800, color: "#0f172a" }}>
                    📚 주제별 피부 · 복약 핵심 가이드
                  </span>
                </div>
                <span style={{ fontSize: "0.71rem", fontWeight: 700, color: "#0f766e", background: "#ffffff", border: "1px solid #99f6e4", padding: "0.16rem 0.58rem", borderRadius: "999px" }}>
                  {activeHealthTopic.badge}
                </span>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.38rem", marginBottom: "0.72rem" }}>
                {SKIN_HEALTH_TOPICS.map((topic) => {
                  const active = topic.id === healthTopicId;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      className="mg-topic-chip"
                      onClick={() => setHealthTopicId(topic.id)}
                      style={{
                        border: active ? "1.5px solid #0f766e" : "1px solid #cbd5e1",
                        background: active ? "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)" : "#ffffff",
                        color: active ? "#ffffff" : "#475569",
                        boxShadow: active ? "0 3px 10px rgba(15, 118, 110, 0.2)" : "none",
                      }}
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "11px", padding: "0.88rem 0.95rem", fontSize: "0.79rem", lineHeight: 1.5, boxShadow: "0 2px 8px rgba(15, 23, 42, 0.02)" }}>
                {/* 핵심 수치 · 기준 칩 3종 */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.36rem", marginBottom: "0.58rem" }}>
                  {activeHealthTopic.keyMetrics.map((metric) => (
                    <span
                      key={metric}
                      style={{
                        fontSize: "0.71rem",
                        fontWeight: 700,
                        color: "#0f766e",
                        background: "#f0fdfa",
                        border: "1px solid #99f6e4",
                        padding: "0.18rem 0.54rem",
                        borderRadius: "7px",
                      }}
                    >
                      {metric}
                    </span>
                  ))}
                </div>

                <p style={{ margin: "0 0 0.62rem 0", color: "#1e293b" }}>{activeHealthTopic.summary}</p>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.48rem" }}>
                  <div style={{ color: "#115e59", background: "#f0fdfa", border: "1px solid #ccfbf1", padding: "0.48rem 0.65rem", borderRadius: "8px" }}>
                    <strong>✅ 권장 수칙:</strong> {activeHealthTopic.actionTip}
                  </div>
                  <div style={{ color: "#991b1b", background: "#fef2f2", border: "1px solid #fee2e2", padding: "0.48rem 0.65rem", borderRadius: "8px" }}>
                    <strong>⚠️ 주의 사항:</strong> {activeHealthTopic.cautionTip}
                  </div>
                </div>

                {/* 주제별 원클릭 연동 버튼 */}
                <div style={{ marginTop: "0.65rem", paddingTop: "0.55rem", borderTop: "1px dashed #e2e8f0", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="mg-welcome-cta-btn"
                    onClick={() => handleTopicCta(activeHealthTopic.ctaType)}
                  >
                    {activeHealthTopic.ctaLabel}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : guideTab === "routine" ? (
          <div style={{ wordBreak: "keep-all" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.95rem" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.48rem", marginBottom: "0.32rem" }}>
                  <span
                    style={{
                      width: "4px",
                      height: "18px",
                      borderRadius: "999px",
                      background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                      display: "inline-block",
                    }}
                  />
                  <h2 style={{ margin: 0, fontSize: "1.16rem", fontWeight: 800, color: "#0f172a" }}>
                    피부 장벽 회복을 위한 4단계 데일리 스킨 루틴
                  </h2>
                </div>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "#475569", lineHeight: 1.5 }}>
                  외용제 치료 효과를 높이고 스테로이드 반동(리바운드)을 줄이기 위한 표준 세안·보습·도포 타임라인입니다.
                </p>
              </div>

              {typeof onOpenScheduler === "function" && (
                <button
                  type="button"
                  className="mg-welcome-cta-btn"
                  onClick={onOpenScheduler}
                >
                  ⏰ 보습 · 도포 알림 설정하기 →
                </button>
              )}
            </div>

            {/* 2×2 대칭 데일리 루틴 카드 */}
            <div className="mg-routine-grid">
              {DAILY_SKIN_ROUTINES.map((r) => (
                <div
                  key={r.step}
                  className="mg-routine-card"
                  style={{ borderLeft: `4px solid ${r.badgeColor}` }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: r.badgeColor,
                      background: r.badgeBg,
                      padding: "0.16rem 0.54rem",
                      borderRadius: "999px",
                      marginBottom: "0.4rem",
                    }}
                  >
                    {r.badge}
                  </span>
                  <div style={{ fontWeight: 800, fontSize: "0.88rem", color: "#0f172a", marginBottom: "0.28rem", lineHeight: 1.35 }}>
                    {r.step}
                  </div>
                  <div style={{ fontSize: "0.79rem", color: "#475569", lineHeight: 1.52 }}>{r.desc}</div>
                </div>
              ))}
            </div>

            {/* 2×2 대칭 악화 유발 요인 박스 */}
            <div style={{ background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)", border: "1px solid #99f6e4", borderRadius: "12px", padding: "0.95rem 1.05rem" }}>
              <strong style={{ fontSize: "0.85rem", color: "#0f766e", display: "block", marginBottom: "0.58rem" }}>
                🌿 피부염 악화 유발 요인 & 환경 관리 체크
              </strong>
              <div className="mg-factor-grid">
                {AGGRAVATING_FACTORS.map((f) => (
                  <div key={f.title} style={{ background: "#ffffff", borderRadius: "9px", padding: "0.58rem 0.78rem", border: "1px solid #ccfbf1" }}>
                    <strong style={{ color: "#115e59", display: "block", marginBottom: "0.14rem" }}>{f.title}</strong>
                    <span style={{ color: "#475569", lineHeight: 1.45 }}>{f.tip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ wordBreak: "keep-all" }}>
            <div style={{ marginBottom: "0.95rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.48rem", marginBottom: "0.32rem" }}>
                <span
                  style={{
                    width: "4px",
                    height: "18px",
                    borderRadius: "999px",
                    background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                    display: "inline-block",
                  }}
                />
                <h2 style={{ margin: 0, fontSize: "1.16rem", fontWeight: 800, color: "#0f172a" }}>
                  AI 스크리닝 주요 분석 범위 (5대 피부 질환)
                </h2>
              </div>
              <p style={{ margin: 0, fontSize: "0.84rem", color: "#475569", lineHeight: 1.5 }}>
                AI 시각 분석 모델이 일상에서 흔히 나타나는 5대 피부 질환의 병변 특징과 자각 증상을 종합해 1차 참고 정보를 제공합니다.
              </p>
            </div>

            {/* 3×2 대칭 그리드 (5대 질환 + 바로 분석 액션 카드) */}
            <div className="mg-disease-grid">
              {TARGET_DISEASES.map((item) => (
                <div key={item.name} className="mg-disease-card">
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.35rem", marginBottom: "0.32rem" }}>
                      <strong style={{ fontSize: "0.88rem", color: "#0f172a" }}>{item.name}</strong>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          color: "#0f766e",
                          background: "#f0fdfa",
                          border: "1px solid #99f6e4",
                          padding: "0.12rem 0.48rem",
                          borderRadius: "999px",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#475569", lineHeight: 1.48 }}>{item.desc}</div>
                  </div>
                </div>
              ))}

              {/* 6번째 대칭 카드: 즉시 병변 사진 분석 유도 */}
              <div
                style={{
                  background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                  border: "1.5px dashed #5eead4",
                  borderRadius: "12px",
                  padding: "0.88rem 0.95rem",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "0.48rem",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#0f766e", marginBottom: "0.24rem" }}>
                    📸 내 병변과 비슷하다면?
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "#475569", lineHeight: 1.45 }}>
                    좌측 문진에서 증상을 고르거나 사진을 올려 1~3순위 유사도와 복약 안전성을 확인해 보세요.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleQuickUpload}
                  style={{
                    alignSelf: "flex-start",
                    border: "none",
                    background: "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)",
                    color: "#ffffff",
                    borderRadius: "8px",
                    padding: "0.34rem 0.7rem",
                    fontSize: "0.73rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 3px 10px rgba(15, 118, 110, 0.22)",
                  }}
                >
                  사진 올려서 확인하기 ↗
                </button>
              </div>
            </div>

            {/* 4대 응급 레드플래그 구조화 박스 */}
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderLeft: "4px solid #dc2626",
                borderRadius: "12px",
                padding: "0.92rem 1.02rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.55rem" }}>
                <strong style={{ fontSize: "0.85rem", color: "#991b1b" }}>
                  🚨 즉시 응급실·전문의 내원이 필요한 위험(레드플래그) 4대 징후
                </strong>
                <span style={{ fontSize: "0.71rem", fontWeight: 700, color: "#b91c1c", background: "#fee2e2", padding: "0.14rem 0.5rem", borderRadius: "999px" }}>
                  자가 스테로이드 도포 즉시 중단
                </span>
              </div>
              <div className="mg-factor-grid">
                {RED_FLAG_SIGNS.map((rf) => (
                  <div
                    key={rf.title}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #fecaca",
                      borderRadius: "8px",
                      padding: "0.52rem 0.72rem",
                    }}
                  >
                    <strong style={{ fontSize: "0.79rem", color: "#991b1b", display: "block", marginBottom: "0.1rem" }}>
                      {rf.icon} {rf.title}
                    </strong>
                    <span style={{ fontSize: "0.75rem", color: "#7f1d1d" }}>{rf.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 통합 카드: 안전 원칙 & 자주 묻는 질문 (FAQ) */}
      <div className="card m-sec-safety" style={{ padding: "1.28rem 1.4rem", wordBreak: "keep-all" }}>
        {/* 상단: 3대 안전 원칙 */}
        <div style={{ marginBottom: "1.05rem", paddingBottom: "1rem", borderBottom: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.7rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span
                style={{
                  width: "4px",
                  height: "16px",
                  borderRadius: "999px",
                  background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                  display: "inline-block",
                }}
              />
              <span style={{ fontSize: "0.92rem", fontWeight: 800, color: "#0f172a" }}>
                🛡️ 안심하고 이용하세요 · 3대 안전 원칙
              </span>
            </div>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0f766e", background: "#f0fdfa", border: "1px solid #99f6e4", padding: "0.16rem 0.56rem", borderRadius: "999px" }}>
              CDSS 신뢰 · 보안 기준
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.62rem" }}>
            {SAFETY_PRINCIPLES.map((sp) => (
              <div key={sp.title} className="mg-safety-card">
                <div style={{ display: "flex", alignItems: "center", gap: "0.48rem", marginBottom: "0.32rem" }}>
                  <span
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "8px",
                      background: "#f0fdfa",
                      border: "1px solid #99f6e4",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.9rem",
                      flexShrink: 0,
                    }}
                  >
                    {sp.icon}
                  </span>
                  <strong style={{ fontSize: "0.82rem", color: "#0f172a", lineHeight: 1.3 }}>
                    {sp.title}
                  </strong>
                </div>
                <div style={{ fontSize: "0.75rem", color: "#64748b", lineHeight: 1.48 }}>
                  {sp.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 하단: 자주 묻는 질문 (FAQ) 2열 아코디언 */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.72rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span
                style={{
                  width: "4px",
                  height: "16px",
                  borderRadius: "999px",
                  background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                  display: "inline-block",
                }}
              />
              <span style={{ fontSize: "0.92rem", fontWeight: 800, color: "#0f172a" }}>
                ❓ 자주 묻는 질문 (FAQ)
              </span>
            </div>
            <span style={{ fontSize: "0.73rem", color: "#64748b" }}>
              항목을 클릭하면 상세 답변이 열립니다
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: "0.6rem",
              alignItems: "start",
            }}
          >
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="mg-faq-card"
                  style={{
                    border: isOpen ? "1.5px solid #5eead4" : "1px solid #e2e8f0",
                    background: isOpen ? "linear-gradient(180deg, #f8fbff 0%, #f0fdfa 100%)" : "#ffffff",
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
                      padding: "0.74rem 0.9rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "0.65rem",
                      cursor: "pointer",
                      fontSize: "0.83rem",
                      fontWeight: 700,
                      color: "#0f172a",
                      wordBreak: "keep-all",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.28rem" }}>
                      <span
                        style={{
                          alignSelf: "flex-start",
                          fontSize: "0.67rem",
                          fontWeight: 700,
                          color: "#0f766e",
                          background: "#f0fdfa",
                          border: "1px solid #99f6e4",
                          padding: "0.1rem 0.48rem",
                          borderRadius: "999px",
                        }}
                      >
                        {item.tag}
                      </span>
                      <span style={{ lineHeight: 1.38 }}>Q. {item.q}</span>
                    </div>
                    <span
                      style={{
                        color: isOpen ? "#0f766e" : "#64748b",
                        background: isOpen ? "#ffffff" : "#f8fafc",
                        border: isOpen ? "1px solid #99f6e4" : "1px solid #e2e8f0",
                        borderRadius: "6px",
                        padding: "0.12rem 0.42rem",
                        fontSize: "0.72rem",
                        flexShrink: 0,
                        marginTop: "0.15rem",
                      }}
                    >
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: "0.66rem 0.9rem 0.82rem 0.9rem",
                        fontSize: "0.79rem",
                        color: "#334155",
                        lineHeight: 1.56,
                        borderTop: "1px solid #ccfbf1",
                        background: "#ffffff",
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
      </div>
    </>
  );
}
