import { useState } from "react";
import { BODY_PART_LABELS } from "./intakeHelpers";

const TARGET_DISEASES = [
  { name: "지루성 피부염", tag: "피지·각질", desc: "두피·안면부 홍반과 노란 인설 동반" },
  { name: "아토피 피부염", tag: "만성·소양", desc: "극심한 가려움과 건조·태선화 병변" },
  { name: "접촉성 피부염", tag: "자극·알레르기", desc: "외부 물질 노출 부위 국소 발진·수포" },
  { name: "건선", tag: "은백색 인설", desc: "경계가 뚜렷한 붉은 판과 두꺼운 각질" },
  { name: "표재성 진균 감염", tag: "백선·칸디다", desc: "고리 모양 경계 확장 및 습윤 부위 병변" },
];

const BODY_PART_CARE_TIPS = {
  FACE: "[얼굴 부위 관리] 안면부는 피부가 얇으므로 세안 시 문지르지 말고, 저자극 무향료 선크림과 보습제로 피부 장벽을 보호하세요.",
  NECK: "[목·귀 주변 관리] 머리카락·옷깃 마찰과 땀 자극이 잦으므로 통풍이 잘되는 면 소재 의류를 입고 땀을 바로 닦아주세요.",
  TRUNK: "[몸통·등·가슴 관리] 땀과 열이 차기 쉬우므로 꽉 끼는 합성섬유 대신 헐렁하고 통기성 좋은 순면 옷을 착용하세요.",
  UPPER_EXTREMITY: "[팔·손 부위 관리] 물이나 세정제 접촉이 잦은 부위이므로 씻은 직후 3분 이내에 보습제를 덧발라 건조·갈라짐을 예방하세요.",
  ARM: "[팔·손 부위 관리] 물이나 세정제 접촉이 잦은 부위이므로 씻은 직후 3분 이내에 보습제를 덧발라 건조·갈라짐을 예방하세요.",
  LOWER_EXTREMITY: "[다리·발 부위 관리] 양말·신발 마찰과 건조가 심해지기 쉬우므로 미온수 샤워 후 보습제를 충분히 바르고 통풍을 유지하세요.",
  INTERTRIGINUOUS: "[접히는 부위 관리] 사타구니·겨드랑이는 습기가 차기 쉬우므로 샤워 후 물기를 완전히 말리고 통풍이 잘되게 관리하세요.",
};

const KNOWN_SOURCE_META = [
  {
    keyword: "FTU",
    tag: "정량 도포 가이드",
    detail: "성인 검지 끝마디 한 줄(약 0.5g = 1 FTU)을 기준으로 양손바닥 넓이에 얇게 펴 바르는 국제 표준 도포 단위입니다.",
    query: "외용 스테로이드 도포량 FTU",
  },
  {
    keyword: "리도멕스",
    tag: "식약처 의약품 정보",
    detail: "프레드니솔론발레로아세테이트 0.15% (5등급 중등도 스테로이드) · 급성 습진·피부염에 단기 적용하며 호전 시 감량합니다.",
    query: "리도멕스크림",
  },
  {
    keyword: "더모베이트",
    tag: "식약처 의약품 정보",
    detail: "클로베타솔프로피오네이트 0.05% (1등급 최강 스테로이드) · 얼굴·접히는 부위 도포 및 2주 이상 연속 사용을 제한합니다.",
    query: "더모베이트연고",
  },
  {
    keyword: "에바스텔",
    tag: "식약처 의약품 정보",
    detail: "에바스틴 10mg (2세대 경구 항히스타민제) · 두드러기·소양증 완화에 쓰이며 타 항히스타민제 중복 복용을 주의합니다.",
    query: "에바스텔정10mg",
  },
  {
    keyword: "프로토픽",
    tag: "식약처 의약품 정보",
    detail: "타크로리무스 0.1% (비스테로이드 면역조절제) · 안면부 장기 유지 관리에 유리하나 초기 열감·자외선 차단이 필요합니다.",
    query: "프로토픽연고",
  },
  {
    keyword: "미보",
    tag: "식약처 의약품 정보",
    detail: "베타시토스테롤 0.25% (화상·창상 보호 연고) · 경미한 1도 화상 습윤 보호에 쓰이며 2도 이상 수포는 진료가 우선입니다.",
    query: "미보연고",
  },
  {
    keyword: "에스로반",
    tag: "식약처 의약품 정보",
    detail: "무피로신 2% (국소 항생제) · 모낭염·농가진 등 2차 세균 감염 억제에 쓰이며 내성 방지를 위해 10일 이내 단기 사용합니다.",
    query: "에스로반연고",
  },
  {
    keyword: "니조랄",
    tag: "식약처 의약품 정보",
    detail: "케토코나졸 2% (항진균 외용액) · 두피·안면 지루성 피부염 및 비듬 원인균 억제에 주 2회 간격으로 활용됩니다.",
    query: "니조랄액",
  },
];

const CONTEXT_GUIDE_CARDS = [
  {
    key: "BURN_BLISTER",
    test: (ctx, pScore) => pScore >= 8 || /물집|수포|화상|화끈/.test(ctx),
    card: {
      title: "화상 · 물집(수포) 병변 스테로이드 금기 기준",
      tag: "안전 경고 기준",
      detail: "열에 의한 화상이나 수포가 잡힌 부위는 초기 냉각과 멸균 거즈 보호가 우선이며, 일반 습진용 스테로이드 연고 도포를 금합니다.",
      url: "https://terms.naver.com/search.naver?query=%ED%99%94%EC%83%81+%EC%9D%91%EA%B8%89%EC%B2%98%EC%B9%98",
    },
  },
  {
    key: "OOZING",
    test: (ctx) => /진물|고름|농가진/.test(ctx),
    card: {
      title: "진물 · 습윤 병변(2차 세균 감염 의심) 관리 기준",
      tag: "감염 주의 기준",
      detail: "진물이 나는 병변에 습진용 스테로이드 연고를 바르면 세균·바이러스 감염이 번질 수 있으므로 국소 항생제 처방 및 전문의 감별이 우선입니다.",
      url: "https://terms.naver.com/search.naver?query=%EB%86%8D%EA%B0%80%EC%A7%84",
    },
  },
  {
    key: "URTICARIA",
    test: (ctx) => /두드러기|팽진|가려움|소양/.test(ctx),
    card: {
      title: "급성 두드러기 · 소양증 항히스타민 복약 기준",
      tag: "증상 맞춤 가이드",
      detail: "2세대 항히스타민제는 졸음이 적으나 음주 및 감기약 중복 복용을 피해야 하며, 입술·눈 부종 동반 시 즉시 진료가 필요합니다.",
      url: "https://terms.naver.com/search.naver?query=%EB%91%90%EB%93%9C%EB%9F%AC%EA%B8%B0",
    },
  },
  {
    key: "ACNE",
    test: (ctx) => /여드름|면포|모낭염|피지/.test(ctx),
    card: {
      title: "여드름 · 모낭염 외용제 자극 및 금기 안내",
      tag: "증상 맞춤 가이드",
      detail: "레티노이드계(아다팔렌)는 임부 금기이며 초기 각질·홍반이 나타날 수 있고, 일반 습진용 스테로이드 연고 오인 도포를 피해야 합니다.",
      url: "https://terms.naver.com/search.naver?query=%EC%97%AC%EB%93%9C%EB%A6%84+%EC%99%B8%EC%9A%A9%EC%A0%9C",
    },
  },
  {
    key: "SCALE",
    test: (ctx) => /각질|인설|건조|건선|지루성|아토피/.test(ctx),
    card: {
      title: "각질 · 피부 장벽 보습(3분 골든타임) 관리 기준",
      tag: "증상 맞춤 가이드",
      detail: "세안·샤워 후 3분 이내 세라마이드 보습제를 도포하고, 두꺼운 인설을 손으로 떼어내거나 스크럽을 사용하면 염증이 악화됩니다.",
      url: "https://terms.naver.com/search.naver?query=%EA%B1%B4%EC%84%A0+%ED%94%BC%EB%B6%80+%EA%B4%80%EB%A6%AC",
    },
  },
  {
    key: "ERYTHEMA",
    test: (ctx) => /홍반|붉어짐|발적|열감/.test(ctx),
    card: {
      title: "홍반(붉어짐) · 급성 피부 발적 관리 및 외용제 선택 기준",
      tag: "증상 맞춤 가이드",
      detail: "국소 홍반은 접촉 자극·열감·초기 습진에서 흔하며, 냉찜질과 보습으로 열감을 낮추고 얼굴·접히는 부위는 약한 등급 외용제를 우선 고려합니다.",
      url: "https://terms.naver.com/search.naver?query=%ED%99%8D%EB%B0%98",
    },
  },
];

const normalizeTextList = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          return (
            item.advice ||
            item.question ||
            item.description ||
            item.text ||
            item.title ||
            ""
          ).trim();
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split(/\n+/)
      .map((s) => s.replace(/^[-•*\d.]+\s*/, "").trim())
      .filter(Boolean);
  }
  return [];
};

const enrichSourceItem = (title, detail, url) => {
  const matched = KNOWN_SOURCE_META.find((m) => title.includes(m.keyword));
  const resolvedQuery = matched ? matched.query : title.replace(/\[[^\]]+\]\s*/g, "").trim();
  return {
    title,
    tag: matched ? matched.tag : "임상 · DUR 참고",
    detail: detail || (matched ? matched.detail : "식약처 e약은요 및 피부과 외용제 안전 투약 기준에 따라 검증된 참고 항목입니다."),
    url: url || `https://terms.naver.com/search.naver?query=${encodeURIComponent(resolvedQuery)}`,
  };
};

const normalizeSources = (raw, combinedContext, pScore) => {
  const baseList = Array.isArray(raw)
    ? raw
        .map((item, idx) => {
          if (typeof item === "string") {
            const clean = item.replace(/^[-•*\s]+/, "").trim();
            return clean ? enrichSourceItem(clean, "", "") : null;
          }
          if (item && typeof item === "object") {
            const title = (item.title || item.source || item.doc_name || `임상 참고 문헌 ${idx + 1}`)
              .replace(/^[-•*\s]+/, "")
              .trim();
            const detail = (item.snippet || item.content || item.summary || item.text || "").trim();
            const url = (item.url || item.link || "").trim();
            return enrichSourceItem(title, detail, url);
          }
          return null;
        })
        .filter(Boolean)
    : [];

  CONTEXT_GUIDE_CARDS.forEach(({ test, card }) => {
    if (test(combinedContext, pScore) && !baseList.some((s) => s.title.includes(card.title.slice(0, 6)))) {
      baseList.push(card);
    }
  });

  return baseList;
};

export default function ClinicalGuideCard({
  lifestyleAdvice,
  doctorQuestions,
  ragReferences,
  primaryDiseaseName = "",
  bodyPart = "",
  symptoms = "",
  medicationsText = "",
  painScore = 0,
  onAskAiQuestion,
}) {
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const rawAdviceList = normalizeTextList(lifestyleAdvice);
  const rawQuestionList = normalizeTextList(doctorQuestions);

  const combinedContext = `${symptoms} ${primaryDiseaseName}`;
  const pScore = Number(painScore) || 0;
  const hasHighPain = pScore >= 8;
  const hasBlisterOrBurn = /물집|수포|화상|화끈/.test(combinedContext);
  const hasOozing = /진물|고름|농가진/.test(combinedContext);
  const hasAcuteSymptom = hasHighPain || hasBlisterOrBurn || hasOozing;

  const clinicalContextKey = (() => {
    if (hasBlisterOrBurn && hasOozing) return "BLISTER_AND_OOZING";
    if (hasHighPain || hasBlisterOrBurn) return "BURN_BLISTER";
    if (hasOozing) return "OOZING";
    if (/두드러기|팽진|가려움|소양/.test(combinedContext)) return "URTICARIA";
    if (/여드름|면포|모낭염|피지/.test(combinedContext)) return "ACNE";
    if (/각질|인설|건조|건선|지루성|아토피/.test(combinedContext)) return "SCALE";
    if (/홍반|붉어짐|발적|열감/.test(combinedContext)) return "ERYTHEMA";
    return "GENERAL";
  })();

  const sourceList = normalizeSources(ragReferences, combinedContext, pScore);

  const adviceList = (() => {
    if (rawAdviceList.length === 0) return [];

    const partTip =
      BODY_PART_CARE_TIPS[(bodyPart || "").toUpperCase()] ||
      "[환부 보호 수칙] 자극이 가해지지 않도록 헐렁한 순면 의류를 착용하고 환부를 청결하게 유지하세요.";

    if (hasAcuteSymptom) {
      const firstRule = hasBlisterOrBurn
        ? "[수포 · 화끈거림 초기 관리] 물집을 억지로 터뜨리지 말고 15~20°C 흐르는 시원한 물이나 식염수 거즈로 5~10분간 열감을 진정시키세요."
        : hasOozing
          ? "[진물 · 습윤 환부 청결] 진물이나 노란 딱지를 손으로 떼어내지 말고, 미온수·생리식염수로 가볍게 씻어낸 뒤 멸균 거즈로 보호하세요."
          : `[극심한 통증 (${pScore}/10점) 우선 대처] 임의의 연고나 민간요법으로 환부를 문지르지 말고, 멸균 거즈로 자극만 차단한 뒤 빠르게 의료기관을 방문하세요.`;

      return [
        firstRule,
        "[스테로이드 연고 자가 도포 중단] 급성 통증·수포·진물이 동반된 병변에 일반 습진용 스테로이드 연고를 바르면 감염이나 조직 손상이 악화될 수 있으니 사용을 멈추세요.",
        "[일반 보습제 · 화장품 주의] 개방된 상처나 극심한 통증 부위에는 향료·기능성 화장품이나 두꺼운 보습제 덧바르기를 피하고 전문의 처방을 우선하세요.",
        partTip,
      ];
    }

    if (rawAdviceList.length >= 4) return rawAdviceList;
    if (rawAdviceList.some((tip) => tip.includes(partTip.slice(0, 8)))) {
      return rawAdviceList;
    }
    return [...rawAdviceList, partTip];
  })();

  const questionList = (() => {
    if (rawQuestionList.length === 0) return [];

    const medList = (medicationsText || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const partLabel = BODY_PART_LABELS[bodyPart] || "환부";
    const diseaseLabel = (primaryDiseaseName || "현재 피부 소견").replace(/\s*\([^)]*\)\s*$/, "");

    if (hasHighPain) {
      return [
        `현재 ${partLabel} 부위에 극심한 통증(${pScore}/10점)이 동반되는데, 단순 습진 외에 대상포진·2차 세균 감염·화상 감별이 필요한 상태인가요?`,
        medList.length > 0
          ? `보유 중인 의약품(${medList.join(", ")})은 즉시 중단하고, 통증 조절과 감염 차단을 위해 어떤 처방으로 바꿔야 할까요?`
          : "통증 조절과 2차 감염 예방을 위해 경구 진통제나 항생제·항바이러스제 등 어떤 처방이 우선인가요?",
        "급성 통증과 염증이 가라앉은 뒤 피부 장벽 회복을 위한 외용제·보습 관리로 전환하는 시점은 언제가 좋을까요?",
      ];
    }

    if (medList.length === 0) {
      return [
        `'${diseaseLabel}' 소견 및 ${partLabel} 피부 두께를 고려할 때 어떤 강도의 외용제 처방이 적합할까요?`,
        "가려움과 염증 완화를 위해 먹는 항히스타민제 병용 복용이 필요한 단계인가요?",
        "연고 사용 기간과 증상 호전 후 보습제 단독 관리로 전환하는 시점은 언제가 좋을까요?",
      ];
    }

    if (hasBlisterOrBurn || hasOozing) {
      return [
        `현재 물집·진물·화끈거림 증상이 동반된 상태인데, 보유 중인 의약품(${medList.join(", ")}) 사용을 중단하고 어떤 처방으로 대체해야 할까요?`,
        "수포나 진물 부위의 2차 세균 감염을 막기 위해 국소 항생제나 습윤 드레싱이 필요한 단계인가요?",
        "급성 염증과 진물이 가라앉은 뒤 피부 장벽 회복을 위한 보습·외용제 전환 시점은 언제가 좋을까요?",
      ];
    }

    return [
      `보유 중인 의약품(${medList.join(", ")})을 '${diseaseLabel}' 소견이 있는 ${partLabel} 부위에 사용해도 적절할까요?`,
      "증상 호전 후 연고 도포 횟수를 줄이고 보습제만 유지하는 시점은 언제가 좋을까요?",
      "처방약 복용·도포 중 졸음이나 따가움 같은 부작용이 나타나면 어떻게 조절해야 할까요?",
    ];
  })();

  const cautionBannerConfig = (() => {
    if (clinicalContextKey === "BLISTER_AND_OOZING") {
      return {
        tone: "danger",
        badge: "수포 · 진물 복합 주의",
        title: "🚨 물집(수포) · 진물 · 화끈거림 병변 응급 및 2차 감염 주의 기준",
        items: [
          { icon: "🚫", label: "스테로이드 외용제 즉시 중단", desc: "수포·진물 부위에 습진 연고를 바르면 2차 세균·바이러스 감염 악화" },
          { icon: "🫧", label: "수포 보호 · 멸균 거즈 유지", desc: "물집을 터뜨리거나 딱지를 떼지 말고 청결한 멸균 거즈로 보호" },
          { icon: "🌡️", label: "38℃ 이상 고열 · 주변 열감 확산", desc: "봉와직염 등 급성 세균 감염 진행 가능성이 있으므로 즉시 진료" },
          { icon: "👄", label: "입술·눈 점막 부종 · 극심한 통증", desc: "전신 수포 확산이나 통증 8점 이상 시 즉시 응급실·전문의 방문" },
        ],
      };
    }
    if (clinicalContextKey === "BURN_BLISTER") {
      return {
        tone: "danger",
        badge: "자가 스테로이드 즉시 중단",
        title: "🚨 화상 · 물집(수포) · 고위험 병변 응급 내원 기준",
        items: [
          { icon: "🌡️", label: "38℃ 이상 고열·오한", desc: "전신 감염 또는 중증 약물 반응 감별 필요" },
          { icon: "🫧", label: "급속히 번지는 물집·진물", desc: "수포를 터뜨리지 말고 멸균 거즈로 보호" },
          { icon: "👄", label: "입술·눈 점막 부종·호흡곤란", desc: "즉시 119 또는 가까운 응급실 내원" },
          { icon: "⚡", label: "극심한 통증 (8점 이상)", desc: "대상포진·2차 세균 감염 우선 진료" },
        ],
      };
    }
    if (clinicalContextKey === "OOZING") {
      return {
        tone: "warn",
        badge: "2차 세균 감염 의심 관찰",
        title: "⚠️ 진물 · 습윤 병변 집중 관찰 및 감염 주의 기준",
        items: [
          { icon: "🦠", label: "2차 세균 감염 감별 필요", desc: "습진·찰과상 부위에 진물·노란 딱지가 생기면 항생제 처방 고려" },
          { icon: "🚫", label: "습진용 스테로이드 자가 도포 중단", desc: "감염성 진물 병변에 스테로이드를 바르면 염증이 넓게 번짐" },
          { icon: "🩹", label: "환부 청결 · 멸균 거즈 보호", desc: "손으로 만지거나 억지로 닦아내지 말고 청결한 상태 유지" },
          { icon: "🌡️", label: "주변 붉은 기 확산 · 발열 시", desc: "봉와직염 등 전신 감염 진행 가능성이 있으므로 즉시 전문 진료" },
        ],
      };
    }
    if (clinicalContextKey === "URTICARIA") {
      return {
        tone: "warn",
        badge: "두드러기 · 혈관부종 관찰",
        title: "⚡ 두드러기 · 심한 가려움 집중 관찰 및 응급 기준",
        items: [
          { icon: "👄", label: "입술·눈꺼풀·목 안쪽 부종", desc: "기도 부종·호흡곤란 동반 시 즉시 응급실 내원" },
          { icon: "❄️", label: "긁음·열감 악화 관리", desc: "손톱 자극 대신 5~10분 냉찜질로 히스타민 진정" },
          { icon: "💊", label: "항히스타민 중복·음주 주의", desc: "감기약·알레르기약 동시 복용 전 성분 확인" },
          { icon: "📅", label: "6주 이상 반복 지속 시", desc: "만성 두드러기 감별을 위한 전문의 진료 권장" },
        ],
      };
    }
    if (clinicalContextKey === "ACNE") {
      return {
        tone: "warn",
        badge: "여드름 · 모낭염 주의",
        title: "🔬 여드름 · 모낭염 외용제 사용 시 집중 주의 기준",
        items: [
          { icon: "🚫", label: "습진용 스테로이드 오인 금지", desc: "여드름·모낭염에 바르면 염증과 붉은 기가 악화됨" },
          { icon: "🤰", label: "레티노이드계 임부 금기", desc: "아다팔렌 등 비타민A 유도체는 임신·수유 중 사용 금지" },
          { icon: "🧴", label: "초기 각질·따가움 조절", desc: "과도한 스크럽·알코올 토너 병용을 피하고 보습 병행" },
          { icon: "🔥", label: "심한 열감·고름 결절 확산 시", desc: "흉터 예방을 위해 피부과 전문의 압출·처방 권장" },
        ],
      };
    }
    if (clinicalContextKey === "SCALE") {
      return {
        tone: "warn",
        badge: "각질 · 장벽 손상 관찰",
        title: "💧 각질 · 건조 · 인설 병변 악화 및 감염 전환 주의 기준",
        items: [
          { icon: "🛑", label: "각질 억지 제거 · 때밀기 금지", desc: "인설을 뜯어내면 출혈과 염증 반동(쾨브너 현상) 유발" },
          { icon: "⏱️", label: "세안 후 3분 보습 골든타임", desc: "무향료 보습제 도포 15분 뒤 처방 연고를 얇게 적용" },
          { icon: "🦠", label: "노란 진물·고름·열감 발생 시", desc: "긁힌 상처의 2차 세균 감염 의심으로 진료 필요" },
          { icon: "🚨", label: "전신 홍반·고열 동반 시", desc: "홍피성 악화 가능성이 있으므로 즉시 전문 진료 권장" },
        ],
      };
    }
    if (clinicalContextKey === "ERYTHEMA") {
      return {
        tone: "warn",
        badge: "홍반 · 급성 발적 관찰",
        title: "🔥 홍반(붉어짐) · 급성 피부 발적 집중 관찰 및 주의 기준",
        items: [
          { icon: "🧊", label: "열감 · 붉은 기 진정 우선", desc: "뜨거운 샤워·사우나·음주를 피하고 5~10분 냉찜질로 혈관 확장 완화" },
          { icon: "😊", label: "얼굴·접히는 부위 고강도 연고 주의", desc: "홍반 가라앉히려고 1~3등급 강한 스테로이드를 임의 도포하지 않기" },
          { icon: "🫧", label: "붉은 반점이 물집·진물로 번질 때", desc: "단순 홍반에서 수포·통증으로 진행되면 대상포진·감염 감별 진료 필요" },
          { icon: "🌡️", label: "전신 발진 · 고열 · 부종 동반 시", desc: "약물 발진 또는 급성 알레르기 반응 가능성이 있으므로 즉시 의료기관 방문" },
        ],
      };
    }
    return {
      tone: "danger",
      badge: "공통 응급 안전 기준",
      title: "🚨 즉시 응급실 · 전문의 내원이 필요한 레드플래그 증상",
      items: [
        { icon: "🌡️", label: "38℃ 이상 고열·오한", desc: "전신 감염 또는 중증 약물 반응 의심" },
        { icon: "🫧", label: "전신 물집·피부 벗겨짐", desc: "자가 연고 중단 후 즉시 의료기관 방문" },
        { icon: "👄", label: "입술·눈 부종·호흡곤란", desc: "급성 알레르기·혈관부종 응급 처치 필요" },
        { icon: "⚡", label: "극심한 통증 (8점 이상)", desc: "감염·화상 감별을 위한 우선 진료 권장" },
      ],
    };
  })();

  const hasPersonalizedGuide =
    adviceList.length > 0 || questionList.length > 0 || sourceList.length > 0;

  const handleCopyQuestions = async () => {
    if (questionList.length === 0 || !navigator.clipboard) return;
    try {
      const formatted = questionList.map((q, i) => `${i + 1}. ${q}`).join("\n");
      await navigator.clipboard.writeText(formatted);
      setCopiedQuestions(true);
      window.setTimeout(() => setCopiedQuestions(false), 2000);
    } catch (e) {
      console.error("질문 복사 실패:", e);
    }
  };

  if (!hasPersonalizedGuide) {
    return (
      <div className="card" style={{ padding: "1.4rem 1.6rem", marginTop: "1.1rem", wordBreak: "keep-all" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.4rem" }}>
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
            <strong style={{ fontSize: "0.96rem", color: "#0f172a" }}>
              🩺 AI 스크리닝 주요 분석 범위 (5대 피부 질환)
            </strong>
          </div>
          <span
            style={{
              fontSize: "0.74rem",
              fontWeight: 700,
              color: "#0f766e",
              background: "#f0fdfa",
              border: "1px solid #99f6e4",
              padding: "0.2rem 0.6rem",
              borderRadius: "999px",
            }}
          >
            ResNet50 멀티모달 분류
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.6rem", marginBottom: "1rem" }}>
          {TARGET_DISEASES.map((item) => (
            <div
              key={item.name}
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderTop: "3px solid #0f766e",
                borderRadius: "10px",
                padding: "0.72rem 0.85rem",
                boxShadow: "0 2px 6px rgba(15, 23, 42, 0.025)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.24rem" }}>
                <strong style={{ fontSize: "0.84rem", color: "#0f172a" }}>{item.name}</strong>
                <span
                  style={{
                    fontSize: "0.67rem",
                    color: "#0f766e",
                    background: "#f0fdfa",
                    border: "1px solid #99f6e4",
                    borderRadius: "999px",
                    padding: "0.06rem 0.42rem",
                    fontWeight: 700,
                  }}
                >
                  {item.tag}
                </span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.42 }}>{item.desc}</div>
            </div>
          ))}
        </div>

        <div
          style={{
            background: "linear-gradient(135deg, #fff5f5 0%, #ffffff 100%)",
            border: "1px solid #fecaca",
            borderLeft: "4px solid #dc2626",
            borderRadius: "10px",
            padding: "0.75rem 0.95rem",
            fontSize: "0.8rem",
            color: "#991b1b",
            lineHeight: 1.5,
          }}
        >
          <strong>🚨 즉시 응급실 내원이 필요한 레드플래그 증상:</strong> 38℃ 이상 고열, 전신으로 빠르게 번지는 물집·피부 벗겨짐, 입술·눈 점막 부종, 호흡곤란 또는 극심한 통증(8점 이상) 동반 시 자가 연고 도포를 중단하고 즉시 의료기관을 방문하세요.
        </div>
      </div>
    );
  }

  const isDangerTone = cautionBannerConfig.tone === "danger";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", wordBreak: "keep-all" }}>
      <style>{`
        .mg-advice-grid,
        .mg-source-grid,
        .mg-caution-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.65rem;
        }
        .mg-clinic-section {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #ccfbf1;
          border-radius: 14px;
          padding: 1.05rem 1.15rem;
        }
        .mg-advice-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 11px;
          padding: 0.82rem 0.92rem;
          display: flex;
          align-items: flex-start;
          gap: 0.62rem;
          font-size: 0.84rem;
          color: #334155;
          line-height: 1.52;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          transition: transform 0.15s ease, box-shadow 0.16s ease, border-color 0.15s ease;
        }
        .mg-advice-card:hover {
          transform: translateY(-1.5px);
          border-color: #5eead4;
          box-shadow: 0 8px 18px rgba(15, 118, 110, 0.09);
        }
        .mg-question-box {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #99f6e4;
          border-left: 4px solid #0f766e;
          border-radius: 14px;
          padding: 1.05rem 1.15rem;
        }
        .mg-question-row {
          background: #ffffff;
          border: 1px solid #ccfbf1;
          border-radius: 10px;
          padding: 0.68rem 0.84rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 0.65rem;
          flex-wrap: wrap;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.025);
          transition: transform 0.14s ease, border-color 0.15s ease, box-shadow 0.16s ease;
        }
        .mg-question-row:hover {
          transform: translateY(-1px);
          border-color: #5eead4;
          box-shadow: 0 6px 14px rgba(15, 118, 110, 0.09);
        }
        .mg-copy-q-btn {
          border: 1px solid #99f6e4;
          background: #ffffff;
          color: #0f766e;
          border-radius: 9px;
          padding: 0.36rem 0.76rem;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: transform 0.14s ease, background-color 0.14s ease, border-color 0.14s ease;
        }
        .mg-copy-q-btn:hover {
          background: #f0fdfa;
          border-color: #0f766e;
          transform: translateY(-1px);
        }
        .mg-copy-q-btn.copied {
          border-color: #5eead4;
          background: #ccfbf1;
          color: #115e59;
        }
        .mg-ask-ai-btn {
          flex-shrink: 0;
          border: none;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          border-radius: 8px;
          padding: 0.34rem 0.7rem;
          font-size: 0.73rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 3px 9px rgba(15, 118, 110, 0.24);
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.15s ease;
        }
        .mg-ask-ai-btn:hover {
          transform: translateY(-1px);
          filter: brightness(1.06);
          box-shadow: 0 5px 13px rgba(15, 118, 110, 0.3);
        }
        .mg-source-details {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #ccfbf1;
          border-radius: 14px;
          padding: 0.95rem 1.1rem;
        }
        .mg-source-summary {
          cursor: pointer;
          font-size: 0.88rem;
          font-weight: 800;
          color: #0f172a;
          user-select: none;
          transition: color 0.14s ease;
        }
        .mg-source-summary:hover {
          color: #0f766e;
        }
        .mg-source-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-top: 3px solid #0f766e;
          border-radius: 11px;
          padding: 0.8rem 0.92rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 0.48rem;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          transition: transform 0.15s ease, box-shadow 0.16s ease, border-color 0.15s ease;
        }
        .mg-source-card:hover {
          transform: translateY(-1.5px);
          border-color: #5eead4;
          box-shadow: 0 8px 18px rgba(15, 118, 110, 0.09);
        }
        .mg-source-link {
          align-self: flex-start;
          font-size: 0.72rem;
          font-weight: 700;
          color: #0f766e;
          background: #f0fdfa;
          border: 1px solid #99f6e4;
          border-radius: 7px;
          padding: 0.2rem 0.54rem;
          text-decoration: none;
          transition: transform 0.14s ease, background-color 0.14s ease, border-color 0.14s ease;
        }
        .mg-source-link:hover {
          transform: translateY(-1px);
          background: #ccfbf1;
          border-color: #5eead4;
        }
        .mg-caution-item {
          background: #ffffff;
          border-radius: 9px;
          padding: 0.58rem 0.76rem;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.025);
          transition: transform 0.14s ease, box-shadow 0.15s ease;
        }
        .mg-caution-item:hover {
          transform: translateY(-1px);
          box-shadow: 0 5px 12px rgba(15, 23, 42, 0.06);
        }
        @media (max-width: 640px) {
          .mg-advice-grid,
          .mg-source-grid,
          .mg-caution-grid {
            grid-template-columns: 1fr;
          }
        }
        @media print {
          .mg-advice-card,
          .mg-question-row,
          .mg-source-card,
          .mg-caution-item {
            box-shadow: none !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* 1. 맞춤형 일상 피부·생활 관리 수칙 (2x2 균형 배치) */}
      {adviceList.length > 0 && (
        <div className="mg-clinic-section">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span
                style={{
                  width: "4px",
                  height: "16px",
                  borderRadius: "999px",
                  background: hasAcuteSymptom
                    ? "linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)"
                    : "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                  display: "inline-block",
                }}
              />
              <strong style={{ fontSize: "0.94rem", color: "#0f172a" }}>
                🌿 맞춤형 일상 피부 · 생활 관리 수칙
              </strong>
            </div>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                color: hasAcuteSymptom ? "#b91c1c" : "#0f766e",
                background: hasAcuteSymptom ? "#fee2e2" : "#ffffff",
                border: hasAcuteSymptom ? "1px solid #fecaca" : "1px solid #99f6e4",
                borderRadius: "999px",
                padding: "0.18rem 0.6rem",
              }}
            >
              {hasAcuteSymptom ? "급성 수포 · 진물 보호 우선" : "환부 · 증상 맞춤 가이드"}
            </span>
          </div>

          <div className="mg-advice-grid">
            {adviceList.map((advice, idx) => {
              const tagMatch = advice.match(/^\[([^\]]+)\]\s*(.*)$/);
              const tagLabel = tagMatch ? tagMatch[1] : "";
              const bodyText = tagMatch ? tagMatch[2] : advice;

              return (
                <div key={idx} className="mg-advice-card">
                  <span
                    style={{
                      flexShrink: 0,
                      width: "22px",
                      height: "22px",
                      borderRadius: "999px",
                      background: hasAcuteSymptom
                        ? "linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)"
                        : "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)",
                      color: "#ffffff",
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginTop: "0.1rem",
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {tagLabel && (
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: "0.69rem",
                          fontWeight: 700,
                          color: hasAcuteSymptom ? "#b91c1c" : "#0f766e",
                          background: hasAcuteSymptom ? "#fef2f2" : "#f0fdfa",
                          border: hasAcuteSymptom ? "1px solid #fecaca" : "1px solid #99f6e4",
                          borderRadius: "6px",
                          padding: "0.1rem 0.48rem",
                          marginBottom: "0.34rem",
                        }}
                      >
                        {tagLabel}
                      </span>
                    )}
                    <div>{bodyText}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. 피부과 진료 시 의료진 질문 체크리스트 + AI 상담 직통 연결 */}
      {questionList.length > 0 && (
        <div className="mg-question-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.75rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "0.18rem" }}>
                <span
                  style={{
                    width: "4px",
                    height: "16px",
                    borderRadius: "999px",
                    background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                    display: "inline-block",
                  }}
                />
                <strong style={{ fontSize: "0.95rem", color: "#0f172a" }}>
                  🩺 병원 진료 시 의사에게 물어볼 핵심 질문
                </strong>
              </div>
              <span style={{ fontSize: "0.76rem", color: "#475569" }}>
                진료 전 메모장에 복사하거나, 우측 버튼으로 AI 복약 상담에게 먼저 질문해 보세요.
              </span>
            </div>

            <button
              type="button"
              className={`no-print mg-copy-q-btn${copiedQuestions ? " copied" : ""}`}
              onClick={handleCopyQuestions}
            >
              {copiedQuestions ? "✓ 질문 복사 완료" : "📋 질문 전체 복사"}
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {questionList.map((q, idx) => (
              <div key={idx} className="mg-question-row">
                <div style={{ flex: 1, minWidth: "220px", fontSize: "0.84rem", color: "#1e293b", lineHeight: 1.5 }}>
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      color: "#0f766e",
                      background: "#f0fdfa",
                      border: "1px solid #99f6e4",
                      borderRadius: "6px",
                      padding: "0.06rem 0.42rem",
                      marginRight: "0.42rem",
                    }}
                  >
                    Q{idx + 1}
                  </span>
                  <span>{q}</span>
                </div>

                {onAskAiQuestion && (
                  <button
                    type="button"
                    className="no-print mg-ask-ai-btn"
                    onClick={() => onAskAiQuestion(q)}
                  >
                    💬 AI에게 바로 묻기
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. 의학적 근거 및 증상·약물 맞춤 출처 (2열 그리드 + 요약·백과 링크) */}
      {sourceList.length > 0 && (
        <details open className="mg-source-details">
          <summary className="mg-source-summary">
            📚 의학적 근거 및 증상·식약처 가이드 출처 ({sourceList.length}건)
          </summary>

          <div className="mg-source-grid" style={{ marginTop: "0.78rem" }}>
            {sourceList.map((src, idx) => (
              <div key={idx} className="mg-source-card">
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", marginBottom: "0.3rem", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "0.83rem", color: "#0f172a" }}>
                      📄 {src.title}
                    </strong>
                    <span
                      style={{
                        fontSize: "0.66rem",
                        fontWeight: 700,
                        color: "#0f766e",
                        background: "#f0fdfa",
                        border: "1px solid #99f6e4",
                        borderRadius: "999px",
                        padding: "0.08rem 0.48rem",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {src.tag}
                    </span>
                  </div>
                  {src.detail && (
                    <div style={{ fontSize: "0.76rem", color: "#475569", lineHeight: 1.48 }}>
                      {src.detail}
                    </div>
                  )}
                </div>

                {src.url && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mg-source-link"
                  >
                    백과 정보 확인 ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* 4. 증상·위험도 맞춤형 집중 관찰 및 응급 주의 기준 */}
      <div
        style={{
          background: isDangerTone
            ? "linear-gradient(135deg, #fff5f5 0%, #ffffff 100%)"
            : "linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)",
          border: isDangerTone ? "1px solid #fecaca" : "1px solid #fde68a",
          borderLeft: isDangerTone ? "4px solid #dc2626" : "4px solid #d97706",
          borderRadius: "14px",
          padding: "1rem 1.1rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.65rem" }}>
          <strong style={{ fontSize: "0.89rem", color: isDangerTone ? "#991b1b" : "#92400e" }}>
            {cautionBannerConfig.title}
          </strong>
          <span
            style={{
              fontSize: "0.7rem",
              fontWeight: 700,
              color: isDangerTone ? "#b91c1c" : "#b45309",
              background: isDangerTone ? "#fee2e2" : "#fef3c7",
              padding: "0.16rem 0.56rem",
              borderRadius: "999px",
            }}
          >
            {cautionBannerConfig.badge}
          </span>
        </div>

        <div className="mg-caution-grid">
          {cautionBannerConfig.items.map((item) => (
            <div
              key={item.label}
              className="mg-caution-item"
              style={{
                border: isDangerTone ? "1px solid #fecaca" : "1px solid #fde68a",
              }}
            >
              <strong style={{ fontSize: "0.8rem", color: isDangerTone ? "#991b1b" : "#78350f", display: "block", marginBottom: "0.14rem" }}>
                {item.icon} {item.label}
              </strong>
              <span style={{ fontSize: "0.75rem", color: "#475569", lineHeight: 1.44 }}>
                {item.desc}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
