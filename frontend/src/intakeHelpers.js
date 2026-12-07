export const BODY_PART_LABELS = {
  FACE: "얼굴",
  NECK: "목·귀 주변",
  TRUNK: "몸통·등·가슴",
  UPPER_EXTREMITY: "팔·손",
  ARM: "팔·손",
  LOWER_EXTREMITY: "다리·발",
  INTERTRIGINUOUS: "접히는 부위·사타구니",
};

export const TRIAGE_LABELS = {
  EMERGENCY_ER: "응급 진료 권장",
  HIGH_URGENT: "우선 진료 권장",
  HIGH: "우선 진료 권장",
  ROUTINE_OUTPATIENT: "일반 외래 권장",
  MEDIUM: "일반 외래 권장",
  SELF_CARE: "보습·경과 관찰",
  LOW: "보습·경과 관찰",
};

export const ALLERGY_OPTIONS = [
  "스테로이드 외용제 과민증",
  "항히스타민제 졸음·과민",
  "항생제(페니실린·마크로라이드) 알레르기",
  "진통소염제(NSAIDs) 알레르기",
  "라놀린·보습제 성분 접촉 알레르기",
];

export const CONDITION_OPTIONS = [
  { code: "PREGNANT", label: "임신 중 또는 수유부" },
  { code: "INFANT_CHILD", label: "영유아·소아 환자" },
  { code: "DIABETES", label: "당뇨병 (피부 감염·위축 주의)" },
  { code: "HYPERTENSION", label: "고혈압·심혈관 질환" },
  { code: "GLAUCOMA_CATARACT", label: "녹내장·백내장 (안면 스테로이드 주의)" },
];

export const QUICK_MED_CHIPS = [
  { name: "더모베이트연고0.05%", cat: "STEROID" },
  { name: "리도멕스크림0.15%", cat: "STEROID" },
  { name: "락티케어로션1%", cat: "STEROID" },
  { name: "다이보베트연고", cat: "STEROID" },
  { name: "프로토픽연고0.1%", cat: "NON_STEROID" },
  { name: "엘리델크림1%", cat: "NON_STEROID" },
  { name: "라미실크림1%", cat: "NON_STEROID" },
  { name: "카네스텐크림", cat: "NON_STEROID" },
  { name: "후시딘연고", cat: "WOUND_ORAL" },
  { name: "마데카솔케어연고", cat: "WOUND_ORAL" },
  { name: "미보연고", cat: "WOUND_ORAL" },
  { name: "비판텐연고", cat: "WOUND_ORAL" },
  { name: "에바스텔정10mg", cat: "WOUND_ORAL" },
  { name: "지르텍정10mg", cat: "WOUND_ORAL" },
  { name: "알레그라정180mg", cat: "WOUND_ORAL" },
];

export const QUICK_SYMPTOM_CHIPS = [
  "가려움",
  "붉어짐(홍반)",
  "각질·건조",
  "물집·수포",
  "진물",
  "따가움·화끈거림",
];

export const ONSET_DURATION_OPTIONS = [
  { value: "오늘 · 1~2일 내 (급성)", label: "오늘 · 1~2일 내", tag: "급성" },
  { value: "3일 ~ 1주 이내 (아급성)", label: "1주 이내", tag: "초기 경과" },
  { value: "2주 ~ 1개월 (지속)", label: "2주 ~ 1개월", tag: "지속" },
  { value: "1개월 이상 (만성 · 재발)", label: "1개월 이상", tag: "만성·재발" },
];

export const ITCH_STAGE_OPTIONS = [
  { value: 0, min: 0, max: 0, stage: "없음", desc: "가려움이 전혀 느껴지지 않음" },
  { value: 2, min: 1, max: 3, stage: "약함", desc: "가끔 신경 쓰이나 일상생활에 지장 없음" },
  { value: 5, min: 4, max: 6, stage: "보통", desc: "자꾸 손이 가고 긁고 싶은 상태" },
  { value: 8, min: 7, max: 8, stage: "심함", desc: "참기 힘들어 계속 긁게 되고 집중이 어려움" },
  { value: 10, min: 9, max: 10, stage: "극심함", desc: "잠을 설칠 정도로 극심한 가려움" },
];

export const PAIN_STAGE_OPTIONS = [
  { value: 0, min: 0, max: 0, stage: "없음", desc: "통증이나 쓰라림이 전혀 없음" },
  { value: 2, min: 1, max: 3, stage: "약함", desc: "살짝 따끔거리거나 경미한 불편감" },
  { value: 5, min: 4, max: 6, stage: "보통", desc: "연속적인 쓰라림·화끈거림이 느껴짐" },
  { value: 8, min: 7, max: 8, stage: "심함", desc: "욱신거리고 아파서 일상·수면이 힘듦" },
  { value: 10, min: 9, max: 10, stage: "극심함", desc: "응급 진료가 필요할 정도로 참기 힘든 통증" },
];

export const isCompletedHistoryItem = (item) =>
  Boolean(
    item &&
      item.primary_disease_name &&
      !item.primary_disease_name.includes("대기") &&
      !item.primary_disease_name.includes("진행")
  );

export const buildQrImageUrl = (targetUrl) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(
    targetUrl
  )}`;

export function getSmartMedicationHints({ symptoms, bodyPart, itchScore, painScore }) {
  const symptomList = (symptoms || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const pScore = Number(painScore) || 0;
  const iScore = Number(itchScore) || 0;
  const part = (bodyPart || "").toUpperCase();

  const isSensitivePart = ["FACE", "NECK", "INTERTRIGINUOUS"].includes(part);
  const hasBlisterOrBurn =
    symptomList.some((s) => ["물집·수포", "따가움·화끈거림"].includes(s)) || pScore >= 8;
  const hasOozing = symptomList.includes("진물");
  const hasItch = symptomList.includes("가려움") || iScore >= 4;
  const hasRedness = symptomList.includes("붉어짐(홍반)");
  const hasDryScale = symptomList.includes("각질·건조");

  const cautionMap = {};
  const rec = [];

  if (isSensitivePart) {
    cautionMap["더모베이트연고0.05%"] = "민감부위주의";
    cautionMap["다이보베트연고"] = "민감부위주의";
  }

  if (hasBlisterOrBurn) {
    cautionMap["더모베이트연고0.05%"] = "화상·수포주의";
    cautionMap["리도멕스크림0.15%"] = "화상·수포주의";
    cautionMap["락티케어로션1%"] = "화상·수포주의";
    cautionMap["다이보베트연고"] = "화상·수포주의";

    if (pScore >= 8) {
      return {
        isAcuteBlocked: true,
        recommendedMeds: [],
        cautionMap,
        summaryText: "🚨 극심한 통증(8점 이상) 단계에서는 임의 연고 도포를 중단하고 전문의 진료가 우선입니다.",
      };
    }
    return {
      isAcuteBlocked: true,
      recommendedMeds: ["미보연고"],
      cautionMap,
      summaryText: "⚠️ 물집·화끈거림 시 스테로이드 연고는 피하고, 초기 화상 보호 연고만 참고하세요.",
    };
  }

  if (hasOozing) {
    cautionMap["더모베이트연고0.05%"] = "진물·감염주의";
    cautionMap["다이보베트연고"] = "진물·감염주의";
    cautionMap["리도멕스크림0.15%"] = "진물·감염주의";
    rec.push("후시딘연고", "마데카솔케어연고");
    if (hasItch) rec.push("지르텍정10mg");
    const uniqueOozing = [...new Set(rec)].slice(0, 3);
    return {
      isAcuteBlocked: false,
      recommendedMeds: uniqueOozing,
      cautionMap,
      summaryText: `💡 진물(감염 의심) 맞춤 추천: ${uniqueOozing.join(", ")}`,
    };
  }

  if (hasRedness) {
    if (isSensitivePart) {
      rec.push("프로토픽연고0.1%", "엘리델크림1%", "락티케어로션1%");
    } else {
      rec.push("리도멕스크림0.15%", "락티케어로션1%");
    }
  }
  if (hasItch) {
    if (!hasRedness && isSensitivePart) {
      rec.push("엘리델크림1%");
    }
    rec.push("지르텍정10mg", "에바스텔정10mg");
  }
  if (hasDryScale) {
    rec.push("비판텐연고");
    if (!isSensitivePart && !hasRedness) {
      rec.push("다이보베트연고");
    }
  }

  const uniqueRec = [...new Set(rec)].slice(0, 3);
  if (uniqueRec.length > 0) {
    return {
      isAcuteBlocked: false,
      recommendedMeds: uniqueRec,
      cautionMap,
      summaryText: `✨ 현재 증상·부위 맞춤: ${uniqueRec.join(", ")}`,
    };
  }

  return {
    isAcuteBlocked: false,
    recommendedMeds: [],
    cautionMap,
    summaryText: "💡 위에서 자각 증상이나 가려움·통증 단계를 고르면 맞춤 의약품이 앞쪽에 정렬됩니다.",
  };
}