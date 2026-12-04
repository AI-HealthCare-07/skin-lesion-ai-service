import React, { useState, useMemo } from "react";

const DRUG_DETAIL_CATALOG = [
  {
    name: "더모베이트연고0.05%",
    category: "STEROID",
    categoryLabel: "스테로이드 1등급 (최강)",
    ingredient: "클로베타솔프로피오네이트 0.05%",
    potency: 1,
    safeForFace: false,
    pros: "두꺼운 태선화 습진, 만성 판상 건선 등 난치성 염증과 심한 가려움을 가장 빠르게 억제함",
    cons: "약효가 매우 강해 2주 이상 연속 사용이나 넓은 부위 도포가 제한됨",
    sideEffects: "피부 얇아짐(위축), 모세혈관 확장, 튼살, 스테로이드성 여드름, 부신 기능 억제",
    misuseWarning: "얼굴·목·사타구니, 화상·물집·진물(감염), 무좀(진균) 부위에 오인 처방·도포 시 증상이 급격히 악화됨",
  },
  {
    name: "다이보베트연고",
    category: "STEROID",
    categoryLabel: "스테로이드 2등급 복합제",
    ingredient: "칼시포트리올 · 베타메타손디프로피오네이트",
    potency: 2,
    safeForFace: false,
    pros: "비타민D 유도체와 스테로이드 복합으로 판상 건선의 두꺼운 각질과 홍반을 동시에 완화함",
    cons: "1일 1회 용법 제한이 엄격하며 주당 최대 사용량(100g)을 초과하면 안 됨",
    sideEffects: "도포 부위 작열감, 고칼슘혈증(과량 사용 시), 피부 위축, 모낭염",
    misuseWarning: "안면부·접히는 부위 및 화상·개방성 상처 금기, 타 스테로이드 연고와 중복 도포 주의",
  },
  {
    name: "리도멕스크림0.15%",
    category: "STEROID",
    categoryLabel: "스테로이드 5등급 (중등도)",
    ingredient: "프레드니솔론발레로아세테이트 0.15%",
    potency: 5,
    safeForFace: true,
    pros: "발림성이 부드럽고 항염 효과가 균형 잡혀 급성 접촉성 피부염·습진에 폭넓게 활용됨",
    cons: "약한 7등급 제제보다는 강하므로 증상 호전 후 장기간 습관성 사용은 피해야 함",
    sideEffects: "장기 연용 시 국소 피부 건조, 홍반 반동(리바운드), 경미한 모낭염",
    misuseWarning: "화상·물집·고름이 동반된 감염성 상처 및 무좀(백선) 부위 오인 도포 금지",
  },
  {
    name: "락티케어로션1%",
    category: "STEROID",
    categoryLabel: "스테로이드 7등급 (약한 강도)",
    ingredient: "하이드로코르티손 1%",
    potency: 7,
    safeForFace: true,
    pros: "전신 흡수율과 부작용 부담이 가장 낮아 얼굴·목·접히는 부위 및 경증 습진 단기 진정에 적합",
    cons: "두꺼운 각질성 병변이나 중증 염증에는 약효가 부족할 수 있음",
    sideEffects: "드물게 일시적 따가움, 건조감, 과민 반응",
    misuseWarning: "순한 등급이라도 수포성 화상이나 세균·진균 감염 부위에는 임의 도포하지 말 것",
  },
  {
    name: "프로토픽연고0.1%",
    category: "NON_STEROID",
    categoryLabel: "비스테로이드 면역조절제",
    ingredient: "타크로리무스수화물 0.1%",
    potency: 0,
    safeForFace: true,
    pros: "스테로이드 성분이 없어 장기 사용해도 피부 위축·모세혈관 확장이 생기지 않아 얼굴·목 아토피에 유리함",
    cons: "기제 특성상 끈적임이 있고 도포 초기 수일간 화끈거림·따가움이 흔하게 나타남",
    sideEffects: "도포 부위 열감·화끈거림, 소양감, 모낭염, 자외선 민감도 증가",
    misuseWarning: "세균·바이러스(단순포진 등) 감염 부위 및 임부·수유부 임의 사용 주의, 사용 중 강한 햇빛 차단 필수",
  },
  {
    name: "엘리델크림1%",
    category: "NON_STEROID",
    categoryLabel: "비스테로이드 면역조절제",
    ingredient: "피메크로리무스 1%",
    potency: 0,
    safeForFace: true,
    pros: "가벼운 크림 제형으로 눈가·얼굴·목 등 민감한 부위의 경증~중등도 아토피 유지 관리에 안전함",
    cons: "중증 급성 염증을 단기간에 가라앉히는 힘은 스테로이드보다 완만함",
    sideEffects: "초기 경미한 작열감·홍반, 피부 감염 감수성 증가",
    misuseWarning: "활동성 피부 감염(농가진·수포성 병변) 및 밀봉 붕대법 병용 금지",
  },
  {
    name: "라미실크림1%",
    category: "ANTIFUNGAL",
    categoryLabel: "항진균 외용제 (살진균)",
    ingredient: "테르비나핀염산염 1%",
    potency: 0,
    safeForFace: true,
    pros: "무좀·체부백선 등 곰팡이균(피부사상균) 세포막을 직접 사멸시켜 비교적 짧은 기간(1~2주)에 효과를 보임",
    cons: "습진이나 알레르기 피부염에는 전혀 효과가 없으며, 칸디다균에는 상대적으로 약함",
    sideEffects: "도포 부위 건조감, 각질 벗겨짐, 경미한 자극감",
    misuseWarning: "습진과 무좀을 오인해 스테로이드 연고와 함께 바르면 곰팡이가 넓게 번지므로 병용 주의",
  },
  {
    name: "카네스텐크림",
    category: "ANTIFUNGAL",
    categoryLabel: "광범위 항진균 외용제",
    ingredient: "클로트리마졸 1%",
    potency: 0,
    safeForFace: true,
    pros: "피부사상균뿐 아니라 칸디다증·어루러기 등 다양한 곰팡이 감염과 사타구니·접히는 부위 진균에 자극이 적음",
    cons: "증상이 사라진 뒤에도 재발 방지를 위해 2~4주간 꾸준히 발라야 함",
    sideEffects: "국소 홍반, 따가움, 접촉성 자극",
    misuseWarning: "가려움이 심하다고 스테로이드 연고와 임의 혼용 시 진균 감염이 악화될 수 있음",
  },
  {
    name: "후시딘연고",
    category: "WOUND_BURN",
    categoryLabel: "국소 항생제 연고",
    ingredient: "퓨시드산나트륨 2%",
    potency: 0,
    safeForFace: true,
    pros: "피부 투과력이 우수해 농가진·모낭염·긁힌 상처의 포도상구균 등 2차 세균 감염 억제에 효과적임",
    cons: "장기간 습관적으로 바르면 항생제 내성균이 생길 수 있어 1주일 이내 단기 사용이 원칙임",
    sideEffects: "드물게 발진, 가려움, 접촉 피부염",
    misuseWarning: "세균 감염이 없는 단순 습진·건조증에 보습제처럼 연용 금지, 광범위 화상은 전문의 진료 우선",
  },
  {
    name: "마데카솔케어연고",
    category: "WOUND_BURN",
    categoryLabel: "상처 보호 · 항생 복합제",
    ingredient: "센텔라정량추출물 · 네오마이신황산염",
    potency: 0,
    safeForFace: true,
    pros: "가벼운 찰과상·열상 부위의 세균 감염을 막으면서 콜라겐 합성을 도와 새살 재생을 보조함",
    cons: "네오마이신 성분 포함으로 민감한 피부에서 접촉 알레르기를 유발할 수 있음",
    sideEffects: "네오마이신에 의한 국소 알레르기성 접촉 피부염, 가려움",
    misuseWarning: "깊은 화상, 심한 출혈, 진물·고름이 많은 상처에는 임의 도포를 멈추고 소독 처치를 받아야 함",
  },
  {
    name: "미보연고",
    category: "WOUND_BURN",
    categoryLabel: "화상 · 창상 보호 연고",
    ingredient: "베타시토스테롤 0.25%",
    potency: 0,
    safeForFace: true,
    pros: "경미한 1도 화상·햇볕 화상 부위에 습윤 환경을 유지해 열감과 당김을 완화하고 피부 보호막을 형성함",
    cons: "항생제나 강력 소염 성분이 아니므로 2도 이상 심한 화상이나 감염 상처를 단독으로 치료할 수 없음",
    sideEffects: "특이 냄새(참기름 유래 기제), 드물게 과민 발진",
    misuseWarning: "물집(수포)이 크게 잡혔거나 터진 2도 이상 화상, 극심한 통증 동반 시 즉시 화상 전문 진료 필요",
  },
  {
    name: "비판텐연고",
    category: "WOUND_BURN",
    categoryLabel: "비스테로이드 피부 재생·보습",
    ingredient: "덱스판테놀 5%",
    potency: 0,
    safeForFace: true,
    pros: "스테로이드·향료·방부제가 없어 영유아·임산부·안면부 건조 갈라짐과 손상된 피부 장벽 회복에 매우 안전함",
    cons: "유분감이 높은 연고 제형이라 지성 피부나 땀이 많은 부위에는 답답하게 느껴질 수 있음",
    sideEffects: "드물게 접촉성 피부 자극",
    misuseWarning: "진물이 나거나 고름이 잡힌 감염성 상처 위에는 두껍게 밀폐 도포하지 말 것",
  },
  {
    name: "에바스텔정10mg",
    category: "ORAL",
    categoryLabel: "2세대 경구 항히스타민제",
    ingredient: "에바스틴 10mg",
    potency: 0,
    safeForFace: true,
    pros: "1세대 약물 대비 졸음 부작용이 적으면서 두드러기·알레르기성 피부염의 가려움을 하루 1회 복용으로 조절함",
    cons: "급성 아나필락시스나 심한 전신 두드러기에는 단독 효과가 제한적일 수 있음",
    sideEffects: "졸음, 입마름(구갈), 두통, 소화불량",
    misuseWarning: "복용 중 음주 금지, 다른 감기약·알레르기약과 항히스타민 성분 중복 복용 주의",
  },
  {
    name: "지르텍정10mg",
    category: "ORAL",
    categoryLabel: "2세대 경구 항히스타민제",
    ingredient: "세티리진염산염 10mg",
    potency: 0,
    safeForFace: true,
    pros: "복용 후 1시간 이내로 약효 발현이 빠르고 두드러기·소양증 완화 효과가 확실함",
    cons: "2세대 중에서는 개인에 따라 졸음이나 나른함이 비교적 잘 나타나는 편임",
    sideEffects: "졸음, 피로감, 구갈, 어지러움",
    misuseWarning: "운전·위험 기계 조작 전 주의, 신장 기능 저하 환자 용량 조절 필요, 음주 금지",
  },
  {
    name: "알레그라정180mg",
    category: "ORAL",
    categoryLabel: "비진정성 경구 항히스타민제",
    ingredient: "펙소페나딘염산염 180mg",
    potency: 0,
    safeForFace: true,
    pros: "뇌혈관장벽 통과가 거의 없어 졸음 부작용이 현저히 적으며 만성 두드러기·가려움에 24시간 지속 효과를 보임",
    cons: "과일 주스(자몽·오렌지·사과)와 함께 복용하면 흡수율이 크게 떨어짐",
    sideEffects: "두통, 구역감, 경미한 어지러움",
    misuseWarning: "반드시 물과 함께 복용해야 하며, 제산제(알루미늄·마그네슘 함유)와 동시 복용 시 2시간 간격 유지",
  },
];

export default function DrugReferencePanel({
  selectedMedsText = "",
  onToggleMed,
  bodyPart = "",
  symptoms = "",
  painScore = 0,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCat, setSelectedCat] = useState("ALL");
  const [expandedDrug, setExpandedDrug] = useState("더모베이트연고0.05%");

  const selectedMedList = useMemo(
    () =>
      (selectedMedsText || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [selectedMedsText]
  );

  const pScore = Number(painScore) || 0;
  const partUpper = (bodyPart || "").toUpperCase();
  const isSensitivePart = ["FACE", "NECK", "INTERTRIGINUOUS"].includes(partUpper);
  const hasAcuteRisk =
    pScore >= 8 ||
    ["물집·수포", "따가움·화끈거림", "진물"].some((kw) => (symptoms || "").includes(kw));


  const isDrugMatched = (drugName) => {
    const baseName = drugName.replace(/(연고|크림|로션|정|0\.05%|0\.15%|0\.1%|1%|10mg|180mg)/g, "");
    return selectedMedList.some(
      (m) => m === drugName || (baseName.length >= 2 && m.includes(baseName))
    );
  };

  const filteredDrugs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return DRUG_DETAIL_CATALOG.filter((drug) => {
      if (selectedCat !== "ALL" && drug.category !== selectedCat) return false;
      if (!q) return true;
      return (
        drug.name.toLowerCase().includes(q) ||
        drug.ingredient.toLowerCase().includes(q) ||
        drug.pros.toLowerCase().includes(q) ||
        drug.misuseWarning.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      const aSel = isDrugMatched(a.name) ? 1 : 0;
      const bSel = isDrugMatched(b.name) ? 1 : 0;
      return bSel - aSel;
    });
  }, [searchTerm, selectedCat, selectedMedList]);

  const getContextWarning = (drug) => {
    if (hasAcuteRisk && drug.potency > 0) {
      return `🚨 현재 급성 통증·수포·진물 조건에서 스테로이드(${drug.potency}등급) 오인 도포 시 감염 악화 위험`;
    }
    if (isSensitivePart && !drug.safeForFace) {
      return `⚠️ 현재 선택된 민감 부위(얼굴·목·접히는 부위)에는 고강도 스테로이드(${drug.potency}등급) 위축 주의`;
    }
    return null;
  };

  return (
    <aside
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "1rem",
        boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)",
        display: "flex",
        flexDirection: "column",
        gap: "0.7rem",
        maxHeight: "1040px",
        overflowY: "auto",
      }}
    >
      {/* 헤더 */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.35rem", marginBottom: "0.28rem" }}>
          <span style={{ fontSize: "0.88rem", fontWeight: 800, color: "#0f172a", whiteSpace: "nowrap" }}>
            💊 의약품 성분 · 장단점 사전
          </span>
          <span
            style={{
              fontSize: "0.66rem",
              fontWeight: 700,
              background: "#eff6ff",
              color: "#0d6efd",
              padding: "0.15rem 0.44rem",
              borderRadius: "999px",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            오인 처방·오남용 방지
          </span>
        </div>
        <p style={{ margin: 0, fontSize: "0.73rem", color: "#64748b", lineHeight: 1.4, wordBreak: "keep-all" }}>
          성분·등급과 장단점, 부작용을 대조해 환자·의료진의 오인 사용을 예방합니다.
        </p>
      </div>

      {/* 검색창 */}
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="약품명, 성분(타크로리무스), 증상(화상·얼굴) 검색..."
        style={{
          width: "100%",
          boxSizing: "border-box",
          padding: "0.45rem 0.65rem",
          borderRadius: "9px",
          border: "1px solid #cbd5e1",
          fontSize: "0.77rem",
          outline: "none",
        }}
      />

      {/* 분류 필터 탭 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.28rem" }}>
        {[
          { id: "ALL", label: "전체(15)" },
          { id: "STEROID", label: "스테로이드" },
          { id: "NON_STEROID", label: "비스테로이드" },
          { id: "ANTIFUNGAL", label: "항진균" },
          { id: "WOUND_BURN", label: "상처·화상" },
          { id: "ORAL", label: "내복약" },
        ].map((tab) => {
          const active = selectedCat === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCat(tab.id)}
              style={{
                border: active ? "1px solid #0d6efd" : "1px solid #e2e8f0",
                background: active ? "#0d6efd" : "#f8fafc",
                color: active ? "#ffffff" : "#475569",
                borderRadius: "6px",
                padding: "0.2rem 0.45rem",
                fontSize: "0.69rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 의약품 상세 카드 리스트 */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
        {filteredDrugs.map((drug) => {
          const isSelected = isDrugMatched(drug.name);
          const isOpen = isSelected || expandedDrug === drug.name;
          const contextWarn = getContextWarning(drug);

          return (
            <div
              key={drug.name}
              style={{
                border: contextWarn
                  ? "1.5px solid #fca5a5"
                  : isSelected
                  ? "1.5px solid #0d6efd"
                  : "1px solid #e2e8f0",
                background: contextWarn ? "#fffafa" : isSelected ? "#f8fbff" : "#ffffff",
                borderRadius: "11px",
                padding: "0.62rem 0.72rem",
                wordBreak: "keep-all",
              }}
            >
              {/* 카드 상단 제목 & 선택 토글 */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.4rem" }}>
                <div
                  onClick={() => setExpandedDrug(isOpen && !isSelected ? "" : drug.name)}
                  style={{ cursor: "pointer", flex: 1 }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.83rem", fontWeight: 800, color: "#0f172a" }}>
                      {drug.name}
                    </span>
                    {isSelected && (
                      <span
                        style={{
                          fontSize: "0.65rem",
                          fontWeight: 800,
                          background: "#0d6efd",
                          color: "#ffffff",
                          padding: "0.08rem 0.4rem",
                          borderRadius: "999px",
                        }}
                      >
                        문진 선택됨
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "0.71rem", color: "#475569", marginTop: "0.14rem" }}>
                    <strong style={{ color: drug.potency > 0 ? "#b45309" : "#0369a1" }}>
                      [{drug.categoryLabel}]
                    </strong>{" "}
                    {drug.ingredient}
                  </div>
                </div>

                {onToggleMed && (
                  <button
                    type="button"
                    onClick={() => onToggleMed(drug.name)}
                    style={{
                      flexShrink: 0,
                      border: isSelected ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                      background: isSelected ? "#eff6ff" : "#f8fafc",
                      color: isSelected ? "#0d6efd" : "#334155",
                      borderRadius: "6px",
                      padding: "0.18rem 0.45rem",
                      fontSize: "0.69rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {isSelected ? "✓ 선택됨" : "+ 담기"}
                  </button>
                )}
              </div>

              {/* 실시간 부위·증상 충돌 경고 */}
              {contextWarn && (
                <div
                  style={{
                    marginTop: "0.42rem",
                    padding: "0.35rem 0.5rem",
                    borderRadius: "7px",
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    fontSize: "0.71rem",
                    fontWeight: 700,
                    color: "#b91c1c",
                    lineHeight: 1.35,
                  }}
                >
                  {contextWarn}
                </div>
              )}

              {/* 상세 내용 (장점 / 단점 / 부작용 / 오인 처방 주의) */}
              {isOpen ? (
                <div style={{ marginTop: "0.5rem", display: "flex", flexDirection: "column", gap: "0.34rem", fontSize: "0.73rem", lineHeight: 1.42 }}>
                  <div style={{ background: "#f0fdf4", padding: "0.35rem 0.5rem", borderRadius: "7px", color: "#166534" }}>
                    <strong>✅ 장점:</strong> {drug.pros}
                  </div>
                  <div style={{ background: "#f8fafc", padding: "0.35rem 0.5rem", borderRadius: "7px", color: "#334155" }}>
                    <strong>⚖️ 단점:</strong> {drug.cons}
                  </div>
                  <div style={{ background: "#fffbeb", padding: "0.35rem 0.5rem", borderRadius: "7px", color: "#92400e" }}>
                    <strong>⚠️ 주요 부작용:</strong> {drug.sideEffects}
                  </div>
                  <div style={{ background: "#fef2f2", padding: "0.35rem 0.5rem", borderRadius: "7px", color: "#991b1b" }}>
                    <strong>🚫 오인 처방·오남용 주의:</strong> {drug.misuseWarning}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setExpandedDrug(drug.name)}
                  style={{
                    marginTop: "0.35rem",
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: "#0d6efd",
                    cursor: "pointer",
                  }}
                >
                  ▾ 장점 · 단점 · 부작용 · 오인 주의 펼치기
                </button>
              )}
            </div>
          );
        })}

        {filteredDrugs.length === 0 && (
          <div style={{ textAlign: "center", padding: "1.2rem 0.5rem", fontSize: "0.76rem", color: "#94a3b8" }}>
            검색 조건과 일치하는 의약품이 없습니다.
          </div>
        )}
      </div>
    </aside>
  );
}