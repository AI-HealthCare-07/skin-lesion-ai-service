import React from "react";
import { parseMedicationSummary } from "./alertHelper";
import { getSmartMedicationHints } from "./intakeHelpers";

const FALLBACK_DRUG_META = {
  미보연고: {
    badge: "화상·창상 보호 연고",
    ingredient: "베타시토스테롤 0.25%",
    lines: [
      { label: "효능·효과", value: "경미한 1도 화상·찰과상 환부의 습윤 환경 유지 및 피부 보호" },
      { label: "용법·용량", value: "환부를 생리식염수·미온수로 가볍게 세정한 뒤 1일 2~3회 환부가 덮일 정도로 얇게 도포" },
      { label: "주의사항", value: "물집이 터져 진물이 심하거나 2도 이상 깊은 화상·열감이 동반되면 즉시 전문의 진료를 받으세요." },
    ],
  },
  "실마진1%크림": {
    badge: "화상 감염 예방 크림",
    ingredient: "설파디아진은 1%",
    lines: [
      { label: "효능·효과", value: "2도 이상 화상 및 피부 궤양 부위의 세균 감염 예방·치료" },
      { label: "용법·용량", value: "환부 세정 후 1일 1~2회 멸균 장갑·거즈를 이용해 2~3mm 두께로 도포" },
      { label: "주의사항", value: "설파제 알레르기·임신 말기·영아에게는 사용을 금하며 전문의 처방에 따라 사용하세요." },
    ],
  },
  에스로반연고: {
    badge: "국소 항생제 연고",
    ingredient: "무피로신 2%",
    lines: [
      { label: "효능·효과", value: "모낭염·농가진·상처 부위 2차 세균 감염 치료 및 억제" },
      { label: "용법·용량", value: "환부를 깨끗이 한 뒤 1일 2~3회 소량을 얇게 펴 바르며 10일 이내 단기 사용" },
      { label: "주의사항", value: "내성균 방지를 위해 장기 연용을 피하고, 눈·코 점막이나 광범위 손상 부위에는 사용하지 마세요." },
    ],
  },
  후시딘연고: {
    badge: "국소 항생제 연고",
    ingredient: "퓨시드산나트륨 2%",
    lines: [
      { label: "효능·효과", value: "세균성 피부 감염증·상처·진물 부위 2차 감염 예방 및 치료" },
      { label: "용법·용량", value: "딱지나 분비물을 가볍게 닦아낸 뒤 1일 1~2회 환부에 적당량 도포" },
      { label: "주의사항", value: "1주일 이상 사용해도 진물·열감이 가라앉지 않으면 전문의 감별이 필요합니다." },
    ],
  },
  마데카솔케어연고: {
    badge: "상처·항생 복합 연고",
    ingredient: "센텔라정량추출물 · 네오마이신황산염",
    lines: [
      { label: "효능·효과", value: "경미한 찰과상·상처 치유 보조 및 2차 세균 감염 예방" },
      { label: "용법·용량", value: "환부 세정 후 1일 1~2회 얇게 펴 바르고 필요 시 멸균 거즈로 보호" },
      { label: "주의사항", value: "항생제(아미노글리코사이드계) 알레르기 이력이 있거나 깊은 화상·수포에는 사용을 피하세요." },
    ],
  },
  비판텐연고: {
    badge: "비스테로이드 피부 보호제",
    ingredient: "덱스판테놀 5%",
    lines: [
      { label: "효능·효과", value: "건조·자극으로 손상된 피부 장벽 회복 및 경미한 피부 발적 진정" },
      { label: "용법·용량", value: "깨끗한 피부에 1일 1~2회 얇게 펴 발라 수분 장벽 보호" },
      { label: "주의사항", value: "삼출물(진물)이 심하거나 감염이 의심되는 개방성 상처에는 단독 사용을 피하세요." },
    ],
  },
  "프로토픽연고0.1%": {
    badge: "비스테로이드 면역조절제",
    ingredient: "타크로리무스수화물 0.1%",
    lines: [
      { label: "효능·효과", value: "아토피·지루성·접촉성 피부염 등 얼굴·목 민감 부위 염증 조절" },
      { label: "용법·용량", value: "보습제 흡수 후 1일 2회 환부에만 아주 얇게 펴 바르며 호전 시 주 2회 유지" },
      { label: "주의사항", value: "도포 초기 수일간 화끈거림·따가움이 일시적으로 나타날 수 있으며 자외선 노출을 피하세요." },
    ],
  },
  "엘리델크림1%": {
    badge: "비스테로이드 면역조절제",
    ingredient: "피메크로리무스 1%",
    lines: [
      { label: "효능·효과", value: "경증~중등도 아토피 및 안면·접히는 부위 습진의 초기·유지 관리" },
      { label: "용법·용량", value: "1일 2회 깨끗하고 건조한 환부에 얇게 펴 바른 뒤 부드럽게 문질러 흡수" },
      { label: "주의사항", value: "바이러스·세균 감염 부위(물집·진물)에는 도포하지 말고 직사광선을 피하세요." },
    ],
  },
  "라미실크림1%": {
    badge: "항진균 외용제",
    ingredient: "테르비나핀염산염 1%",
    lines: [
      { label: "효능·효과", value: "무좀(족부백선)·완선·체부백선 등 피부사상균 진균 감염 치료" },
      { label: "용법·용량", value: "환부와 주변 1~2cm 넓이까지 1일 1~2회 깨끗이 씻고 건조한 뒤 얇게 도포" },
      { label: "주의사항", value: "겉으로 가려움이 사라져도 재발 방지를 위해 권장 기간(1~2주) 동안 꾸준히 바르세요." },
    ],
  },
  카네스텐크림: {
    badge: "광범위 항진균 크림",
    ingredient: "클로트리마졸 1%",
    lines: [
      { label: "효능·효과", value: "칸디다성 피부염·어루러기·백선 등 표재성 곰팡이 감염 치료" },
      { label: "용법·용량", value: "1일 2~3회 환부를 건조시킨 상태에서 얇게 펴 바름" },
      { label: "주의사항", value: "일반 습진용 스테로이드 연고와 혼동해 바르면 곰팡이가 번질 수 있으니 단독 사용하세요." },
    ],
  },
  "디페린겔0.1%": {
    badge: "여드름 치료제 (레티노이드)",
    ingredient: "아다팔렌 0.1%",
    lines: [
      { label: "효능·효과", value: "면포성·염증성 여드름의 모공 각화 정상화 및 피지·면포 개선" },
      { label: "용법·용량", value: "저녁 세안 후 물기를 완전히 말린 뒤 여드름 부위에만 1일 1회 소량 도포" },
      { label: "주의사항", value: "임부·임신 가능 여성 금기이며, 초기 각질·건조감이 생기면 보습제를 함께 사용하세요." },
    ],
  },
  에바스텔정10mg: {
    badge: "2세대 경구 항히스타민제",
    ingredient: "에바스틴 10mg",
    lines: [
      { label: "효능·효과", value: "두드러기·습진·피부염에 동반되는 가려움증(소양증) 완화" },
      { label: "용법·용량", value: "성인 기준 1일 1회 1정(10mg)을 물과 함께 경구 복용" },
      { label: "주의사항", value: "다른 감기약·알레르기약과 항히스타민 성분 중복을 피하고 복용 중 음주를 삼가세요." },
    ],
  },
  지르텍정10mg: {
    badge: "2세대 경구 항히스타민제",
    ingredient: "세티리진염산염 10mg",
    lines: [
      { label: "효능·효과", value: "알레르기성 두드러기 및 급·만성 피부 가려움증 조절" },
      { label: "용법·용량", value: "성인 기준 1일 1회 1정(10mg) 복용 (졸음이 올 경우 취침 전 복용 권장)" },
      { label: "주의사항", value: "개인에 따라 졸음·구강 건조가 나타날 수 있으므로 운전·위험 기계 조작 시 주의하세요." },
    ],
  },
  씨잘정5mg: {
    badge: "2세대 경구 항히스타민제",
    ingredient: "레보세티리진염산염 5mg",
    lines: [
      { label: "효능·효과", value: "만성 특발성 두드러기 및 알레르기성 소양증 완화" },
      { label: "용법·용량", value: "성인 기준 1일 1회 1정(5mg)을 식사와 관계없이 물과 함께 복용" },
      { label: "주의사항", value: "신장 기능이 저하된 환자는 용량 조절이 필요하며 복용 중 음주를 피하세요." },
    ],
  },
  알레그라정180mg: {
    badge: "비진정성 경구 항히스타민제",
    ingredient: "펙소페나딘염산염 180mg",
    lines: [
      { label: "효능·효과", value: "졸음 부담을 줄인 성인 만성 두드러기 증상 완화" },
      { label: "용법·용량", value: "성인 기준 1일 1회 1정(180mg)을 식전 물과 함께 복용" },
      { label: "주의사항", value: "자몽·오렌지·사과 주스나 제산제와 함께 복용하면 흡수가 떨어지므로 2시간 간격을 두세요." },
    ],
  },
};

export function getFilteredMedicationGuide({
  report,
  symptoms = "",
  bodyPart = "TRUNK",
  itchScore = 0,
  painScore = 0,
  selectedAllergies = [],
  selectedConditions = [],
}) {
  const rawMeds = report?.guide?.medication_guide || [];
  if (rawMeds.length === 0) {
    return { safeMedicationGuide: [], filteredRefNotices: [] };
  }

  const smartHints = getSmartMedicationHints({
    symptoms,
    bodyPart,
    itchScore,
    painScore,
  });

  const pScore = Number(painScore) || 0;
  const partUpper = String(bodyPart || "").toUpperCase();
  const isSensitivePart = ["FACE", "NECK", "INTERTRIGINUOUS"].includes(partUpper);
  const hasAcuteLesionSymptom = ["물집", "수포", "진물", "화상", "화끈"].some((kw) =>
    String(symptoms || "").includes(kw)
  );
  const isPregnant = selectedConditions.includes("PREGNANT");
  const isPediatric = selectedConditions.includes("PEDIATRIC");
  const hasSteroidAllergy = selectedAllergies.some((a) => a.includes("스테로이드"));
  const hasAntibioticAllergy = selectedAllergies.some((a) => a.includes("항생제"));
  const hasAntihistamineAllergy = selectedAllergies.some((a) => a.includes("항히스타민"));

  const notices = [];
  const filtered = rawMeds.filter((m) => {
    const rawName = String(m.drug_name || "");
    const isReferenceDrug = rawName.startsWith("[질환 참고 약물]");
    if (!isReferenceDrug) return true;

    const cleanName = rawName.replace(/^\[질환 참고 약물\]\s*/, "").trim();
    const fullText = `${cleanName} ${m.ingredient || ""} ${m.guidance_summary || ""}`;
    const isSteroid =
      /스테로이드|더모베이트|다이보베트|에로콤|리도멕스|데소웬|락티케어|쎄레스톤지|히드로코르티손|프레드니솔론|클로베타솔|베타메타손|모메타손|데소나이드/.test(
        fullText
      );
    const isMidHighSteroid =
      /더모베이트|다이보베트|에로콤|리도멕스|쎄레스톤지|1등급|2등급|3등급|4등급|5등급|클로베타솔|베타메타손|모메타손|프레드니솔론/.test(
        fullText
      );
    const hasCautionInIntake = Boolean(smartHints.cautionMap[cleanName]);

    let excludeReason = "";
    if (pScore >= 8) {
      excludeReason = `극심한 통증(${pScore}/10점)`;
    } else if (hasAcuteLesionSymptom && (isSteroid || hasCautionInIntake)) {
      excludeReason = "물집·수포·진물·화끈거림 등 급성 병변";
    } else if (isSensitivePart && (isMidHighSteroid || hasCautionInIntake)) {
      excludeReason = "얼굴·목·접히는 민감 부위 흡수 위험";
    } else if (isPregnant && (isMidHighSteroid || /디페린|아다팔렌|레티노이드/.test(fullText))) {
      excludeReason = "임신·수유부 안전 기준";
    } else if (isPediatric && isMidHighSteroid) {
      excludeReason = "영유아·소아 안전 기준";
    } else if (hasSteroidAllergy && isSteroid) {
      excludeReason = "스테로이드 외용제 알레르기 이력";
    } else if (
      hasAntibioticAllergy &&
      /후시딘|에스로반|마데카솔|쎄레스톤지|퓨시드산|무피로신|네오마이신|겐타마이신/.test(fullText)
    ) {
      excludeReason = "항생제 알레르기 이력";
    } else if (
      hasAntihistamineAllergy &&
      /에바스텔|지르텍|씨잘|알레그라|세티리진|에바스틴|펙소페나딘|로라타딘/.test(fullText)
    ) {
      excludeReason = "항히스타민제 알레르기 이력";
    }

    if (excludeReason) {
      notices.push({ drugName: cleanName, reason: excludeReason });
      return false;
    }
    return true;
  });

  return { safeMedicationGuide: filtered, filteredRefNotices: notices };
}

export default function MedicationGuideCard({
  report,
  symptoms = "",
  itchScore = 0,
  painScore = 0,
  medDurWarnings = [],
  safeMedicationGuide = [],
  filteredRefNotices = [],
  schedules = [],
  onQuickAddSchedule,
  onNextZone,
}) {
  const symText = String(symptoms || "");
  const diseaseText = String(report?.screening?.primary_disease_name || "");
  const combinedMedCtx = `${symText} ${diseaseText}`;
  const pScore = Number(painScore) || 0;
  const iScore = Number(itchScore) || 0;

  const hasBurnOrBlister = pScore >= 8 || /물집|수포|화상|화끈/.test(combinedMedCtx);
  const hasOozing = /진물|고름|농가진/.test(combinedMedCtx);
  const hasAcne = /여드름|면포|모낭염|피지/.test(combinedMedCtx);
  const hasUrticaria = iScore >= 7 || /두드러기|팽진|가려움|소양/.test(combinedMedCtx);
  const hasScale = /각질|인설|건조|건선|지루성|아토피/.test(combinedMedCtx);
  const hasErythema = /홍반|붉어짐|발적|열감/.test(combinedMedCtx);

  const medContext = (() => {
    if (hasBurnOrBlister) {
      return {
        key: "BURN_BLISTER",
        tone: "danger",
        titlePrefix: "병변 면적 환산 참고량",
        badge: "스테로이드 · 밀폐 보습 중단",
        instruction:
          "검지 손가락 끝마디 한 줄(1 FTU = 약 0.5g) 기준 면적 환산치입니다. 물집·화끈거림 증상이 있을 때는 일반 보습제 덧바르기나 스테로이드 연고를 피하고, 처방된 화상·창상 보호 연고만 환부를 덮을 정도로 얇게 적용하세요.",
      };
    }
    if (hasOozing) {
      return {
        key: "OOZING",
        tone: "warn",
        titlePrefix: "국소 도포 면적 참고량",
        badge: "2차 감염 주의 · 세정 후 도포",
        instruction:
          "진물·습윤 병변에는 두꺼운 보습제나 습진용 스테로이드 연고를 덧바르지 마세요. 미온수·생리식염수로 분비물을 가볍게 씻어낸 뒤 처방된 국소 항생제 외용제만 환부에 얇게 펴 바르세요.",
      };
    }
    if (hasAcne) {
      return {
        key: "ACNE",
        tone: "warn",
        titlePrefix: "국소 점적 도포 기준",
        badge: "넓은 도포 금지 · 병변만 소량",
        instruction:
          "여드름·모낭염 외용제는 일반 습진처럼 넓은 면적에 FTU 단위로 펴 바르지 않습니다. 세안 후 면봉이나 깨끗한 손끝으로 좁쌀·염증 부위에만 소량씩 점찍듯 바르고, 습진용 스테로이드 연고 오인 도포를 피하세요.",
      };
    }
    if (hasUrticaria) {
      return {
        key: "URTICARIA",
        tone: "info",
        titlePrefix: "권장 도포량",
        badge: "냉찜질 진정 후 도포 · 항히스타민 병행",
        instruction:
          "두드러기·심한 가려움 동반 시에는 먼저 5~10분 냉찜질로 열감을 낮춘 뒤 외용제를 얇게 펴 바르세요. 가려움이 넓게 퍼진 경우에는 경구 항히스타민제 정시 복용이 우선이며, 긁어서 상처가 난 부위에는 자극성 연고를 피하세요.",
      };
    }
    if (hasScale) {
      return {
        key: "SCALE",
        tone: "success",
        titlePrefix: "권장 도포량",
        badge: "보습 3분 골든타임 → 15분 후 도포",
        instruction:
          "각질·건조 병변은 세안·샤워 후 3분 이내 무향료 보습제를 먼저 충분히 바르고, 15분 흡수된 뒤 검지 한 마디(1 FTU = 약 0.5g) 기준으로 피부결을 따라 얇게 도포하세요. 각질을 손으로 떼어내지 마세요.",
      };
    }
    if (hasErythema) {
      return {
        key: "ERYTHEMA",
        tone: "info",
        titlePrefix: "권장 도포량",
        badge: "열감 진정 후 얇게 도포",
        instruction:
          "홍반(붉어짐) 부위는 미온수 세안이나 짧은 냉찜질로 피부 열감을 먼저 내린 뒤 권장 FTU만큼 얇게 펴 바르세요. 특히 얼굴·목·접히는 부위는 약물 흡수율이 높으므로 저강도 외용제 또는 비스테로이드제를 우선 사용하세요.",
      };
    }
    return {
      key: "GENERAL",
      tone: "info",
      titlePrefix: "권장 도포량",
      badge: "표준 FTU 정량 가이드",
      instruction: report?.guide?.ftu_dosage_guide?.instruction || "",
    };
  })();

  const ftuToneStyle =
    medContext.tone === "danger"
      ? { background: "linear-gradient(135deg, #fff5f5 0%, #fef2f2 100%)", border: "1px solid #fecaca", color: "#991b1b" }
      : medContext.tone === "warn"
        ? { background: "linear-gradient(135deg, #fffbeb 0%, #fefce8 100%)", border: "1px solid #fde68a", color: "#78350f" }
        : medContext.tone === "success"
          ? { background: "linear-gradient(135deg, #f0fdf4 0%, #f0fdfa 100%)", border: "1px solid #99f6e4", color: "#115e59" }
          : {};

  const getContextualDrugTip = (drugName, ingredientText, badgeText) => {
    const full = `${drugName} ${ingredientText} ${badgeText}`;
    const isOralAntihistamine = /에바스텔|지르텍|씨잘|알레그라|항히스타민/.test(full);
    const isTopicalAntibiotic = /에스로반|후시딘|마데카솔|항생/.test(full);
    const isBurnProtect = /미보|실마진|화상/.test(full);
    const isAcneAgent = /디페린|아다팔렌|여드름/.test(full);
    const isSteroid =
      /스테로이드|리도멕스|더모베이트|다이보베트|에로콤|데소웬|락티케어|쎄레스톤지/.test(full);

    if (medContext.key === "BURN_BLISTER" && isBurnProtect) {
      return "🩹 화상·수포 보호 적용: 물집을 터뜨리지 않은 상태에서 환부 위에 얇게 펴 바르세요.";
    }
    if (medContext.key === "OOZING" && isTopicalAntibiotic) {
      return "🦠 진물·2차 감염 국소 적용: 식염수로 진물을 가볍게 닦아낸 뒤 7~10일 이내 단기 도포하세요.";
    }
    if (medContext.key === "URTICARIA" && isOralAntihistamine) {
      return "⚡ 두드러기·소양증 우선 복약: 가려움이 심할 때 정시 복용하고 타 감기약과 성분 중복을 피하세요.";
    }
    if (medContext.key === "ACNE" && isAcneAgent) {
      return "🔬 여드름 국소 점적: 저녁 세안 후 건조된 병변에만 소량 바르고 보습제를 함께 사용하세요.";
    }
    if (medContext.key === "SCALE" && (isSteroid || /프로토픽|엘리델|비판텐/.test(full))) {
      return "💧 각질·장벽 맞춤 순서: 세안 후 3분 내 보습제 도포 → 15분 흡수 뒤 권장 FTU만큼 얇게 바르세요.";
    }
    if (medContext.key === "ERYTHEMA" && !isOralAntihistamine && !isAcneAgent) {
      return "🧊 홍반 열감 진정 후 도포: 5~10분 냉찜질로 붉은 기와 열감을 먼저 낮춘 뒤 얇게 펴 바르세요.";
    }
    return "";
  };

  const ftuGuide = report?.guide?.ftu_dosage_guide || {};
  const grams = ftuGuide.estimated_grams ?? ftuGuide.recommended_grams;

  return (
    <div className="card" style={{ wordBreak: "keep-all" }}>
      <style>{`
        .mg-ftu-card {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #99f6e4;
          border-left: 4px solid #0f766e;
          color: #115e59;
          padding: 1rem 1.12rem;
          border-radius: 13px;
          font-size: 0.9rem;
          line-height: 1.52;
          word-break: keep-all;
        }
        .mg-ftu-card.tone-danger {
          border-left-color: #dc2626 !important;
        }
        .mg-ftu-card.tone-warn {
          border-left-color: #d97706 !important;
        }
        .mg-ftu-card.tone-success {
          border-left-color: #0f766e !important;
        }
        .mg-med-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-top: 3px solid #0f766e;
          border-radius: 13px;
          margin: 0;
          padding: 1rem 1.1rem;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
          transition: transform 0.16s ease, box-shadow 0.18s ease, border-color 0.16s ease;
          word-break: keep-all;
        }
        .mg-med-card.high-potency {
          border-top-color: #dc2626;
        }
        .mg-med-card:hover {
          transform: translateY(-2px);
          border-color: #5eead4;
          box-shadow: 0 10px 22px rgba(15, 118, 110, 0.09);
        }
        .mg-sched-mini-btn {
          border: 1px solid #99f6e4;
          background: #f0fdfa;
          color: #0f766e;
          border-radius: 8px;
          padding: 0.26rem 0.62rem;
          font-size: 0.73rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.14s ease, background-color 0.14s ease, border-color 0.14s ease;
          white-space: nowrap;
        }
        .mg-sched-mini-btn:hover {
          background: #ccfbf1;
          border-color: #5eead4;
          transform: translateY(-1px);
        }
        .mg-sched-mini-btn.registered {
          border-color: #5eead4;
          background: #ccfbf1;
          color: #115e59;
        }
        .mg-next-zone-btn {
          border: none;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          border-radius: 10px;
          padding: 0.52rem 1.02rem;
          font-size: 0.81rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.24);
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.16s ease;
        }
        .mg-next-zone-btn:hover {
          transform: translateY(-1.5px);
          filter: brightness(1.06);
          box-shadow: 0 7px 16px rgba(15, 118, 110, 0.3);
        }
        @media print {
          .mg-med-card {
            box-shadow: none !important;
            transform: none !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "0.9rem",
          paddingBottom: "0.7rem",
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span
            style={{
              width: "4px",
              height: "18px",
              borderRadius: "999px",
              background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
              display: "inline-block",
              flexShrink: 0,
            }}
          />
          <h2 className="card-title" style={{ margin: 0 }}>
            연고 적정량(FTU) 및 맞춤형 복약 가이드
          </h2>
        </div>
        <span
          style={{
            fontSize: "0.73rem",
            fontWeight: 800,
            color: "#0f766e",
            background: "#f0fdfa",
            border: "1px solid #99f6e4",
            borderRadius: "999px",
            padding: "0.24rem 0.72rem",
          }}
        >
          🛡️ 식약처 e약은요 · 심평원 DUR 검증
        </span>
      </div>

      {medDurWarnings.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", marginBottom: "0.85rem" }}>
          {medDurWarnings.map((warn, idx) => (
            <div key={`med-dur-${idx}`} className="alert-box alert-danger" style={{ marginBottom: 0, wordBreak: "keep-all" }}>
              <div className="alert-title">⚠️ [DUR 약물 중복 · 금기 경고 - {warn.drug_name}]</div>
              <div style={{ fontSize: "0.84rem", lineHeight: 1.5 }}>{warn.warning_message || warn.message}</div>
            </div>
          ))}
        </div>
      )}

      <div className={`ftu-box mg-ftu-card tone-${medContext.tone}`} style={ftuToneStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
          <strong style={{ fontSize: "0.93rem" }}>
            📏 {medContext.titlePrefix} ({ftuGuide.body_part_label}): {ftuGuide.recommended_ftu} FTU
            {typeof grams === "number" ? ` (${grams}g)` : ""}
          </strong>
          <span
            style={{
              fontSize: "0.71rem",
              fontWeight: 700,
              padding: "0.16rem 0.58rem",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.9)",
              border: "1px solid rgba(15,23,42,0.1)",
            }}
          >
            {medContext.badge}
          </span>
        </div>
        <div style={{ marginTop: "0.38rem", lineHeight: 1.55, fontSize: "0.86rem" }}>{medContext.instruction}</div>
      </div>

      {filteredRefNotices.length > 0 && (
        <div
          style={{
            marginTop: "0.78rem",
            padding: "0.75rem 0.98rem",
            background: "linear-gradient(135deg, #fff5f5 0%, #ffffff 100%)",
            border: "1px solid #fecaca",
            borderLeft: "4px solid #dc2626",
            borderRadius: "11px",
            fontSize: "0.79rem",
            color: "#991b1b",
            lineHeight: 1.5,
            wordBreak: "keep-all",
          }}
        >
          <strong>🛡️ 안전 우선 필터링 적용:</strong> 현재 선택하신{" "}
          <strong>{Array.from(new Set(filteredRefNotices.map((n) => n.reason))).join(", ")}</strong>{" "}
          조건에서는 오인 도포·부작용 위험이 있어 일반 질환 참고 약물(
          {filteredRefNotices.map((n) => n.drugName).join(", ")}) 추천이 자동 제외되었습니다.
        </div>
      )}

      {safeMedicationGuide.length === 0 ? (
        <div
          style={{
            marginTop: "0.9rem",
            padding: "1rem 1.12rem",
            background: "linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)",
            border: "1px solid #fde68a",
            borderLeft: "4px solid #d97706",
            borderRadius: "12px",
            fontSize: "0.84rem",
            color: "#92400e",
            lineHeight: 1.55,
            wordBreak: "keep-all",
          }}
        >
          <strong>🛡️ 안전 우선 보호 안내:</strong> 현재 입력된 보유 의약품이 없거나, 급성 화상·물집·고통증·저신뢰도 병변이 감지되어 임의의 외용 스테로이드 참고 약물 추천이 제한되었습니다. 자가 연고 도포를 피하고 피부과 전문의 진료 후 처방에 따라 사용해 주세요.
        </div>
      ) : (
        <div className="mg-med-grid">
          {safeMedicationGuide.map((m, idx) => {
            const { gradeBadge, lines } = parseMedicationSummary(m.guidance_summary);
            const cleanKey = String(m.drug_name || "").replace(/^\[[^\]]+\]\s*/, "").trim();
            const isGenericFallback =
              m.ingredient === "사용자 입력 의약품" ||
              String(m.guidance_summary || "").includes("입력하신 국소 외용제의");
            const fallbackMeta = isGenericFallback ? FALLBACK_DRUG_META[cleanKey] : null;

            const displayBadge = String((fallbackMeta ? fallbackMeta.badge : gradeBadge) || "");
            const displayIngredient = fallbackMeta ? fallbackMeta.ingredient : m.ingredient;
            const displayLines = fallbackMeta ? fallbackMeta.lines : lines;
            const isHighPotency = displayBadge.includes("1등급") || displayBadge.includes("초강력");
            const contextualTip = getContextualDrugTip(cleanKey, displayIngredient, displayBadge);
            const isScheduled = schedules.some((s) => s.drug_name === m.drug_name);

            return (
              <div
                key={idx}
                className={`med-item mg-med-card${isHighPotency ? " high-potency" : ""}`}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.52rem" }}>
                  <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                    <strong style={{ fontSize: "0.96rem", color: "#0f172a" }}>💊 {m.drug_name}</strong>
                    {displayBadge && (
                      <span
                        style={{
                          fontSize: "0.71rem",
                          fontWeight: 700,
                          padding: "0.16rem 0.54rem",
                          borderRadius: "999px",
                          background: isHighPotency ? "#fee2e2" : "#f0fdfa",
                          color: isHighPotency ? "#b91c1c" : "#0f766e",
                          border: isHighPotency ? "1px solid #fecaca" : "1px solid #99f6e4",
                        }}
                      >
                        {displayBadge}
                      </span>
                    )}
                  </div>

                  {onQuickAddSchedule && (
                    <button
                      type="button"
                      className={`no-print mg-sched-mini-btn${isScheduled ? " registered" : ""}`}
                      onClick={() => onQuickAddSchedule(m.drug_name, displayLines[1]?.value || displayLines[0]?.value)}
                    >
                      {isScheduled ? "✓ 알림 등록됨" : "⏰ + 알림 등록"}
                    </button>
                  )}
                </div>

                <div style={{ marginBottom: "0.52rem" }}>
                  <span style={{ fontSize: "0.73rem", fontWeight: 600, color: "#475569", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "7px", padding: "0.22rem 0.56rem", display: "inline-block" }}>
                    성분: {displayIngredient}
                  </span>
                </div>

                {contextualTip && (
                  <div
                    style={{
                      marginBottom: "0.58rem",
                      padding: "0.44rem 0.64rem",
                      borderRadius: "9px",
                      background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                      border: "1px solid #99f6e4",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      color: "#115e59",
                      lineHeight: 1.44,
                    }}
                  >
                    {contextualTip}
                  </div>
                )}

                <ul style={{ margin: 0, paddingLeft: "1.05rem", display: "flex", flexDirection: "column", gap: "0.32rem", fontSize: "0.82rem", color: "#334155", lineHeight: 1.52 }}>
                  {displayLines
                    .filter((line) => {
                      const v = (line.value || "").trim();
                      if (!v || v.startsWith("[")) return false;
                      if (v === m.drug_name || v === displayIngredient) return false;
                      return true;
                    })
                    .map((line, lIdx) => {
                      const cleanLabel = (line.label || "").replace(/^[^\]]*\]\s*/, "");
                      const cleanValue = (line.value || "").replace(/^[^\]]*\]\s*/, "");
                      return (
                        <li key={lIdx}>
                          {cleanLabel && <strong style={{ color: "#0f172a" }}>{cleanLabel}: </strong>}
                          <span>{cleanValue}</span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {onNextZone && (
        <div className="no-print" style={{ marginTop: "1rem", textAlign: "right" }}>
          <button
            type="button"
            className="mg-next-zone-btn"
            onClick={onNextZone}
          >
            다음: 생활 관리 · 진료 질문 보기 →
          </button>
        </div>
      )}
    </div>
  );
}
