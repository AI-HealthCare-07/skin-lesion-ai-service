import React, { useState, useMemo } from "react";

const DRUG_DETAIL_CATALOG = [
  // 1. 외용 스테로이드 (6종)
  {
    name: "더모베이트연고0.05%",
    searchQuery: "더모베이트연고",
    category: "STEROID",
    categoryLabel: "스테로이드 1등급 (최강)",
    ingredient: "클로베타솔프로피오네이트 0.05%",
    appearance: "백색~미황색의 반투명한 연고 (알루미늄 튜브)",
    potency: 1,
    safeForFace: false,
    pros: "두꺼운 태선화 습진, 만성 판상 건선 등 난치성 염증과 심한 가려움을 가장 빠르게 억제함",
    cons: "약효가 매우 강해 2주 이상 연속 사용이나 넓은 부위 도포가 제한됨",
    sideEffects: "피부 얇아짐(위축), 모세혈관 확장, 튼살, 스테로이드성 여드름, 부신 기능 억제",
    misuseWarning: "얼굴·목·사타구니, 화상·물집·진물(감염), 무좀(진균) 부위에 오인 처방·도포 시 증상이 급격히 악화됨",
  },
  {
    name: "다이보베트연고",
    searchQuery: "다이보베트연고",
    category: "STEROID",
    categoryLabel: "스테로이드 2등급 복합제",
    ingredient: "칼시포트리올 · 베타메타손디프로피오네이트",
    appearance: "미황색의 반투명 연고 (튜브 제형)",
    potency: 2,
    safeForFace: false,
    pros: "비타민D 유도체와 스테로이드 복합으로 판상 건선의 두꺼운 각질과 홍반을 동시에 완화함",
    cons: "1일 1회 용법 제한이 엄격하며 주당 최대 사용량(100g)을 초과하면 안 됨",
    sideEffects: "도포 부위 작열감, 고칼슘혈증(과량 사용 시), 피부 위축, 모낭염",
    misuseWarning: "안면부·접히는 부위 및 화상·개방성 상처 금기, 타 스테로이드 연고와 중복 도포 주의",
  },
  {
    name: "에로콤크림0.1%",
    searchQuery: "에로콤크림",
    category: "STEROID",
    categoryLabel: "스테로이드 3등급 (중강도)",
    ingredient: "모메타손푸로에이트 0.1%",
    appearance: "백색~회백색의 불투명 크림 (튜브 제형)",
    potency: 3,
    safeForFace: false,
    pros: "하루 1회 도포로도 항염 효과가 길게 유지되며 몸통·팔다리의 중등도 습진과 건선에 폭넓게 쓰임",
    cons: "흡수력이 높은 편이므로 얼굴이나 유소아 기저귀 부위에는 장기 연용하지 않아야 함",
    sideEffects: "국소 따가움, 모낭염, 장기 사용 시 피부 얇아짐 및 색소 변화",
    misuseWarning: "단순포진·대상포진 물집이나 세균·곰팡이 감염 부위에 오인 도포 시 병변이 급속히 번짐",
  },
  {
    name: "리도멕스크림0.15%",
    searchQuery: "리도멕스크림",
    category: "STEROID",
    categoryLabel: "스테로이드 5등급 (중등도)",
    ingredient: "프레드니솔론발레로아세테이트 0.15%",
    appearance: "백색의 부드러운 유액상 크림 (튜브 제형)",
    potency: 5,
    safeForFace: true,
    pros: "발림성이 부드럽고 항염 효과가 균형 잡혀 급성 접촉성 피부염·습진에 폭넓게 활용됨",
    cons: "약한 7등급 제제보다는 강하므로 증상 호전 후 장기간 습관성 사용은 피해야 함",
    sideEffects: "장기 연용 시 국소 피부 건조, 홍반 반동(리바운드), 경미한 모낭염",
    misuseWarning: "화상·물집·고름이 동반된 감염성 상처 및 무좀(백선) 부위 오인 도포 금지",
  },
  {
    name: "데소웬로션0.05%",
    searchQuery: "데소웬로션",
    category: "STEROID",
    categoryLabel: "스테로이드 6등급 (순한 로션)",
    ingredient: "데소나이드 0.05%",
    appearance: "백색의 묽은 로션 제형 (플라스틱 병)",
    potency: 6,
    safeForFace: true,
    pros: "끈적임이 적은 액상 로션 타입이라 얼굴·목·접히는 부위 및 두피 경계부 경증~중등도 피부염에 적합함",
    cons: "사용 전 충분히 흔들어 발라야 하며, 눈 주위에 흘러 들어가지 않도록 주의해야 함",
    sideEffects: "일시적 따가움, 건조감, 눈가 장기 도포 시 안압 상승 주의",
    misuseWarning: "순한 등급이라도 여드름·주사(안면홍조)나 곰팡이 감염 부위에 보습 로션처럼 남용 금지",
  },
  {
    name: "락티케어로션1%",
    searchQuery: "락티케어로션",
    category: "STEROID",
    categoryLabel: "스테로이드 7등급 (약한 강도)",
    ingredient: "하이드로코르티손 1%",
    appearance: "백색의 유동성 로션 (플라스틱 병)",
    potency: 7,
    safeForFace: true,
    pros: "전신 흡수율과 부작용 부담이 가장 낮아 얼굴·목·접히는 부위 및 경증 습진 단기 진정에 적합",
    cons: "두꺼운 각질성 병변이나 중증 염증에는 약효가 부족할 수 있음",
    sideEffects: "드물게 일시적 따가움, 건조감, 과민 반응",
    misuseWarning: "순한 등급이라도 수포성 화상이나 세균·진균 감염 부위에는 임의 도포하지 말 것",
  },

  // 2. 비스테로이드 · 장벽 재생 (4종)
  {
    name: "프로토픽연고0.1%",
    searchQuery: "프로토픽연고",
    category: "NON_STEROID",
    categoryLabel: "비스테로이드 면역조절제",
    ingredient: "타크로리무스수화물 0.1%",
    appearance: "백색~미황색의 반투명 연고 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "스테로이드 성분이 없어 장기 사용해도 피부 위축·모세혈관 확장이 생기지 않아 얼굴·목 아토피에 유리함",
    cons: "기제 특성상 끈적임이 있고 도포 초기 수일간 화끈거림·따가움이 흔하게 나타남",
    sideEffects: "도포 부위 열감·화끈거림, 소양감, 모낭염, 자외선 민감도 증가",
    misuseWarning: "세균·바이러스(단순포진 등) 감염 부위 및 임부·수유부 임의 사용 주의, 사용 중 강한 햇빛 차단 필수",
  },
  {
    name: "엘리델크림1%",
    searchQuery: "엘리델크림",
    category: "NON_STEROID",
    categoryLabel: "비스테로이드 면역조절제",
    ingredient: "피메크로리무스 1%",
    appearance: "백색의 매끄러운 크림 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "가벼운 크림 제형으로 눈가·얼굴·목 등 민감한 부위의 경증~중등도 아토피 유지 관리에 안전함",
    cons: "중증 급성 염증을 단기간에 가라앉히는 힘은 스테로이드보다 완만함",
    sideEffects: "초기 경미한 작열감·홍반, 피부 감염 감수성 증가",
    misuseWarning: "활동성 피부 감염(농가진·수포성 병변) 및 밀봉 붕대법 병용 금지",
  },
  {
    name: "비판텐연고",
    searchQuery: "비판텐연고",
    category: "NON_STEROID",
    categoryLabel: "비스테로이드 피부 재생·보습",
    ingredient: "덱스판테놀 5%",
    appearance: "미황색의 유분감 있는 불투명 연고 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "스테로이드·향료·방부제가 없어 영유아·임산부·안면부 건조 갈라짐과 손상된 피부 장벽 회복에 매우 안전함",
    cons: "유분감이 높은 연고 제형이라 지성 피부나 땀이 많은 부위에는 답답하게 느껴질 수 있음",
    sideEffects: "드물게 접촉성 피부 자극",
    misuseWarning: "진물이 나거나 고름이 잡힌 감염성 상처 위에는 두껍게 밀폐 도포하지 말 것",
  },
  {
    name: "유리아크림200mg/g",
    searchQuery: "유리아크림",
    category: "NON_STEROID",
    categoryLabel: "각질 연화 · 고보습제",
    ingredient: "우레아 200mg/g",
    appearance: "백색의 부드러운 크림 (튜브·단지형 용기)",
    potency: 0,
    safeForFace: false,
    pros: "건선, 어린선, 발뒤꿈치·팔꿈치의 두꺼워진 각질층 수분을 끌어당겨 거친 각질을 부드럽게 녹여줌",
    cons: "갈라진 상처나 민감한 얼굴 피부에 바르면 심한 따가움과 자극이 발생할 수 있음",
    sideEffects: "도포 부위 따가움, 화끈거림, 국소 홍반",
    misuseWarning: "눈 주위·입술 점막·염증이 심해 진물이 나는 급성 습진 부위 도포 금지",
  },

  // 3. 항진균 · 지루성 피부염 (4종)
  {
    name: "라미실크림1%",
    searchQuery: "라미실크림",
    category: "ANTIFUNGAL",
    categoryLabel: "항진균 외용제 (살진균)",
    ingredient: "테르비나핀염산염 1%",
    appearance: "백색의 매끄러운 크림 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "무좀·체부백선 등 곰팡이균(피부사상균) 세포막을 직접 사멸시켜 비교적 짧은 기간(1~2주)에 효과를 보임",
    cons: "습진이나 알레르기 피부염에는 전혀 효과가 없으며, 칸디다균에는 상대적으로 약함",
    sideEffects: "도포 부위 건조감, 각질 벗겨짐, 경미한 자극감",
    misuseWarning: "습진과 무좀을 오인해 스테로이드 연고와 함께 바르면 곰팡이가 넓게 번지므로 병용 주의",
  },
  {
    name: "카네스텐크림",
    searchQuery: "카네스텐크림",
    category: "ANTIFUNGAL",
    categoryLabel: "광범위 항진균 외용제",
    ingredient: "클로트리마졸 1%",
    appearance: "백색의 균질한 크림 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "피부사상균뿐 아니라 칸디다증·어루러기 등 다양한 곰팡이 감염과 사타구니·접히는 부위 진균에 자극이 적음",
    cons: "증상이 사라진 뒤에도 재발 방지를 위해 2~4주간 꾸준히 발라야 함",
    sideEffects: "국소 홍반, 따가움, 접촉성 자극",
    misuseWarning: "가려움이 심하다고 스테로이드 연고와 임의 혼용 시 진균 감염이 악화될 수 있음",
  },
  {
    name: "니조랄액2%",
    searchQuery: "니조랄액",
    category: "ANTIFUNGAL",
    categoryLabel: "지루성 피부염 · 항진균 외용액",
    ingredient: "케토코나졸 2%",
    appearance: "분홍색~적주황색의 점조성 액체 (플라스틱 병)",
    potency: 0,
    safeForFace: true,
    pros: "두피·안면 지루성 피부염과 비듬, 어루러기의 원인균(말라세지아 효모균) 증식을 효과적으로 억제함",
    cons: "샴푸처럼 거품을 내어 3~5분간 방치 후 헹궈내야 하며, 너무 자주 쓰면 모발과 피부가 건조해질 수 있음",
    sideEffects: "두피 건조감, 가려움, 모발 뻣뻣함, 드물게 접촉 피부염",
    misuseWarning: "눈에 들어가지 않도록 주의하고, 단순 건조 비듬에 매일 일반 샴푸처럼 과도하게 사용하지 말 것",
  },
  {
    name: "풀케어네일라카",
    searchQuery: "풀케어네일라카",
    category: "ANTIFUNGAL",
    categoryLabel: "손발톱 무좀 전용 외용제",
    ingredient: "시클로피록스 8%",
    appearance: "무색~미황색의 투명한 액체 (브러시 내장 유리병)",
    potency: 0,
    safeForFace: false,
    pros: "갈아낼 필요 없이 손발톱 판에 직접 침투해 조갑백선(손발톱 무좀) 곰팡이를 억제함",
    cons: "새 손발톱이 자라날 때까지 손톱은 약 6개월, 발톱은 9~12개월 이상 꾸준히 발라야 함",
    sideEffects: "손발톱 주변 피부의 경미한 발적·인설",
    misuseWarning: "손발톱 전용 제제이므로 피부 환부나 얼굴·점막에 절대 바르지 말 것",
  },

  // 4. 상처 · 화상 · 국소 항생제 (6종)
  {
    name: "후시딘연고",
    searchQuery: "후시딘연고",
    category: "WOUND_BURN",
    categoryLabel: "국소 항생제 연고",
    ingredient: "퓨시드산나트륨 2%",
    appearance: "백색~미황색의 반투명 연고 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "피부 투과력이 우수해 농가진·모낭염·긁힌 상처의 포도상구균 등 2차 세균 감염 억제에 효과적임",
    cons: "장기간 습관적으로 바르면 항생제 내성균이 생길 수 있어 1주일 이내 단기 사용이 원칙임",
    sideEffects: "드물게 발진, 가려움, 접촉 피부염",
    misuseWarning: "세균 감염이 없는 단순 습진·건조증에 보습제처럼 연용 금지, 광범위 화상은 전문의 진료 우선",
  },
  {
    name: "에스로반연고",
    searchQuery: "에스로반연고",
    category: "WOUND_BURN",
    categoryLabel: "국소 항생제 연고 (무피로신)",
    ingredient: "무피로신 2%",
    appearance: "백색의 수용성 연고 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "모낭염·농가진·가벼운 외상 감염에 항균 범위가 넓고 씻어내기 편한 수용성 기제로 되어 있음",
    cons: "내성 방지를 위해 10일 이상 연속 사용하지 않으며, 넓은 화상 부위에는 신장 부담 주의가 필요함",
    sideEffects: "도포 부위 화끈거림, 따가움, 가려움",
    misuseWarning: "눈·코 점막 내부 도포 주의, 바이러스 수포(단순포진)나 무좀에는 항균 효과가 없음",
  },
  {
    name: "마데카솔케어연고",
    searchQuery: "마데카솔케어연고",
    category: "WOUND_BURN",
    categoryLabel: "상처 보호 · 항생 복합제",
    ingredient: "센텔라정량추출물 · 네오마이신황산염",
    appearance: "백색의 불투명 연고 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "가벼운 찰과상·열상 부위의 세균 감염을 막으면서 콜라겐 합성을 도와 새살 재생을 보조함",
    cons: "네오마이신 성분 포함으로 민감한 피부에서 접촉 알레르기를 유발할 수 있음",
    sideEffects: "네오마이신에 의한 국소 알레르기성 접촉 피부염, 가려움",
    misuseWarning: "깊은 화상, 심한 출혈, 진물·고름이 많은 상처에는 임의 도포를 멈추고 소독 처치를 받아야 함",
  },
  {
    name: "쎄레스톤지크림",
    searchQuery: "쎄레스톤지크림",
    category: "WOUND_BURN",
    categoryLabel: "스테로이드 · 항생제 복합 크림",
    ingredient: "베타메타손발레레이트 · 겐타마이신황산염",
    appearance: "백색의 균질한 크림 (튜브 제형)",
    potency: 4,
    safeForFace: false,
    pros: "습진성 피부염에 2차 세균 감염이 동반된 경우 염증과 세균 증식을 동시에 조절함",
    cons: "중강도 스테로이드와 항생제가 함께 들어 있어 단순 상처나 만성 습진에 무분별하게 연용하면 안 됨",
    sideEffects: "항생제 내성균 증식, 피부 위축, 모세혈관 확장, 접촉 알레르기",
    misuseWarning: "만능 연고로 오인해 얼굴·무좀·바이러스 수포·화상에 바르면 병변이 크게 악화됨",
  },
  {
    name: "미보연고",
    searchQuery: "미보연고",
    category: "WOUND_BURN",
    categoryLabel: "화상 · 창상 보호 연고",
    ingredient: "베타시토스테롤 0.25%",
    appearance: "황갈색의 참기름 향이 나는 유성 연고 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "경미한 1도 화상·햇볕 화상 부위에 습윤 환경을 유지해 열감과 당김을 완화하고 피부 보호막을 형성함",
    cons: "항생제나 강력 소염 성분이 아니므로 2도 이상 심한 화상이나 감염 상처를 단독으로 치료할 수 없음",
    sideEffects: "특이 냄새(참기름 유래 기제), 드물게 과민 발진",
    misuseWarning: "물집(수포)이 크게 잡혔거나 터진 2도 이상 화상, 극심한 통증 동반 시 즉시 화상 전문 진료 필요",
  },
  {
    name: "실마진1%크림",
    searchQuery: "실마진1%크림",
    category: "WOUND_BURN",
    categoryLabel: "화상 감염 예방 전문 크림",
    ingredient: "설파디아진은 1%",
    appearance: "백색의 부드러운 크림 (튜브·단지형 용기)",
    potency: 0,
    safeForFace: false,
    pros: "2도 이상 화상 및 궤양 상처에서 녹농균 등 세균 감염을 폭넓게 차단함",
    cons: "설파제(술폰아미드) 알레르기 환자나 임부·신생아에게는 사용할 수 없으며 햇빛 노출 시 회색 변색 가능",
    sideEffects: "국소 작열감, 발진, 광과민 피부 변색, 설파제 과민 반응",
    misuseWarning: "가벼운 찰과상이나 습진에 임의 사용하지 말고, 화상 병변은 반드시 의료진 소독 지침에 따를 것",
  },

  // 5. 여드름 · 항바이러스 (3종)
  {
    name: "아시클로버크림",
    searchQuery: "아시클로버크림",
    category: "ACNE_VIRAL",
    categoryLabel: "국소 항바이러스 외용제",
    ingredient: "아시클로버 5%",
    appearance: "백색의 균질한 크림 (소형 튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "입술·얼굴 주변 단순포진(헤르페스) 초기 따끔거림 및 물집 단계에서 바이러스 증식을 억제함",
    cons: "발병 초기(24~48시간 이내)에 4시간 간격으로 발라야 효과가 높으며, 일반 습진·모낭염에는 효과가 없음",
    sideEffects: "도포 부위 일시적 작열감, 따가움, 건조감",
    misuseWarning: "입술 물집을 단순 습진으로 오인해 스테로이드 연고를 바르면 바이러스가 번지므로 절대 혼용 금지",
  },
  {
    name: "디페린겔0.1%",
    searchQuery: "디페린겔",
    category: "ACNE_VIRAL",
    categoryLabel: "레티노이드계 여드름 외용제",
    ingredient: "아다팔렌 0.1%",
    appearance: "백색의 반투명 겔 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "모공 각질 탈락을 정상화해 좁쌀(면포성)·염증성 여드름과 피지 막힘을 근본적으로 개선함",
    cons: "사용 초기 2~4주간 각질 일어남, 건조함, 붉어짐(레티노이드 자극 반응)이 흔히 동반됨",
    sideEffects: "피부 건조, 박리(각질), 홍반, 자외선 민감성 증가",
    misuseWarning: "임부 및 임신 가능성이 있는 여성은 사용 금기이며, 습진·화상 부위나 고농도 각질제거제와 병용 금지",
  },
  {
    name: "벤작AC겔2.5%",
    searchQuery: "벤작AC겔",
    category: "ACNE_VIRAL",
    categoryLabel: "여드름 항균 · 각질 용해 겔",
    ingredient: "과산화벤조일 2.5%",
    appearance: "백색의 균질한 수성 겔 (튜브 제형)",
    potency: 0,
    safeForFace: true,
    pros: "여드름균(C. acnes)을 직접 살균하며 항생제 내성을 유발하지 않아 화농성 여드름에 효과적임",
    cons: "표백 작용이 있어 머리카락이나 컬러 수건·베개 커버가 탈색될 수 있고 피부 건조를 유발함",
    sideEffects: "국소 따가움, 건조감, 각질 벗겨짐, 접촉 피부염",
    misuseWarning: "눈가·입술·상처 부위 도포 금지, 민감한 안면 홍조(주사)나 접촉 피부염에 바르면 자극이 심해짐",
  },

  // 6. 경구 항히스타민제 (4종)
  {
    name: "에바스텔정10mg",
    searchQuery: "에바스텔정10mg",
    category: "ORAL",
    categoryLabel: "2세대 경구 항히스타민제",
    ingredient: "에바스틴 10mg",
    appearance: "백색의 원형 필름코팅정 (식별표기: EBA10)",
    potency: 0,
    safeForFace: true,
    pros: "1세대 약물 대비 졸음 부작용이 적으면서 두드러기·알레르기성 피부염의 가려움을 하루 1회 복용으로 조절함",
    cons: "급성 아나필락시스나 심한 전신 두드러기에는 단독 효과가 제한적일 수 있음",
    sideEffects: "졸음, 입마름(구갈), 두통, 소화불량",
    misuseWarning: "복용 중 음주 금지, 다른 감기약·알레르기약과 항히스타민 성분 중복 복용 주의",
  },
  {
    name: "지르텍정10mg",
    searchQuery: "지르텍정10mg",
    category: "ORAL",
    categoryLabel: "2세대 경구 항히스타민제",
    ingredient: "세티리진염산염 10mg",
    appearance: "백색의 장방형 필름코팅정 · 분할선 있음 (식별표기: Y/Y)",
    potency: 0,
    safeForFace: true,
    pros: "복용 후 1시간 이내로 약효 발현이 빠르고 두드러기·소양증 완화 효과가 확실함",
    cons: "2세대 중에서는 개인에 따라 졸음이나 나른함이 비교적 잘 나타나는 편임",
    sideEffects: "졸음, 피로감, 구갈, 어지러움",
    misuseWarning: "운전·위험 기계 조작 전 주의, 신장 기능 저하 환자 용량 조절 필요, 음주 금지",
  },
  {
    name: "씨잘정5mg",
    searchQuery: "씨잘정5mg",
    category: "ORAL",
    categoryLabel: "2세대 개량 항히스타민제",
    ingredient: "레보세티리진염산염 5mg",
    appearance: "백색의 타원형 필름코팅정 (식별표기: Y)",
    potency: 0,
    safeForFace: true,
    pros: "세티리진의 활성 이성질체만 정제해 절반 용량으로도 동등한 항히스타민 효과와 빠른 가려움 진정을 보임",
    cons: "개인 체질에 따라 졸음이나 입마름이 나타날 수 있으며 중증 신장애 환자는 복용 금기임",
    sideEffects: "졸음, 피로, 구갈, 두통",
    misuseWarning: "기존 지르텍(세티리진)과 동일 계열이므로 절대 중복 복용하지 말 것",
  },
  {
    name: "알레그라정180mg",
    searchQuery: "알레그라정180mg",
    category: "ORAL",
    categoryLabel: "비진정성 경구 항히스타민제",
    ingredient: "펙소페나딘염산염 180mg",
    appearance: "연한 복숭아색의 장방형 필름코팅정 (식별표기: 018)",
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
  const [onlyFaceSafe, setOnlyFaceSafe] = useState(false);
  const [expandAll, setExpandAll] = useState(false);
  const [expandedDrug, setExpandedDrug] = useState("");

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
    const baseName = drugName.replace(
      /(연고|크림|로션|액|네일라카|겔|정|0\.05%|0\.15%|0\.1%|1%|2%|2\.5%|5mg|10mg|180mg|200mg\/g)/g,
      ""
    );
    return selectedMedList.some(
      (m) => m === drugName || (baseName.length >= 2 && m.includes(baseName))
    );
  };

  const categoryCounts = useMemo(() => {
    const counts = {
      ALL: DRUG_DETAIL_CATALOG.length,
      STEROID: 0,
      NON_STEROID: 0,
      ANTIFUNGAL: 0,
      WOUND_BURN: 0,
      ACNE_VIRAL: 0,
      ORAL: 0,
    };
    DRUG_DETAIL_CATALOG.forEach((d) => {
      if (counts[d.category] !== undefined) counts[d.category] += 1;
    });
    return counts;
  }, []);

  const filteredDrugs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return DRUG_DETAIL_CATALOG.filter((drug) => {
      if (selectedCat !== "ALL" && drug.category !== selectedCat) return false;
      if (onlyFaceSafe && !drug.safeForFace) return false;
      if (!q) return true;
      return (
        drug.name.toLowerCase().includes(q) ||
        drug.ingredient.toLowerCase().includes(q) ||
        drug.categoryLabel.toLowerCase().includes(q) ||
        drug.pros.toLowerCase().includes(q) ||
        drug.misuseWarning.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      const aSel = isDrugMatched(a.name) ? 1 : 0;
      const bSel = isDrugMatched(b.name) ? 1 : 0;
      return bSel - aSel;
    });
  }, [searchTerm, selectedCat, onlyFaceSafe, selectedMedList]);

  const getContextWarning = (drug) => {
    if (hasAcuteRisk && drug.potency > 0) {
      return `🚨 현재 급성 통증·수포·진물 조건에서 스테로이드(${drug.potency}등급) 오인 도포 시 감염 악화 위험`;
    }
    if (isSensitivePart && !drug.safeForFace) {
      return drug.potency > 0
        ? `⚠️ 현재 선택된 민감 부위(얼굴·목·접히는 부위)에는 고강도 스테로이드(${drug.potency}등급) 위축 주의`
        : `⚠️ 현재 선택된 민감 부위(얼굴·목·접히는 부위)에는 자극·오남용 우려로 도포 주의`;
    }
    return null;
  };

  const getDrugTheme = (drug) => {
    if (drug.potency === 1 || drug.potency === 2 || drug.potency === 3 || drug.potency === 4) {
      return {
        accent: "#dc2626",
        badgeBg: "#fef2f2",
        badgeBorder: "#fecaca",
        badgeColor: "#b91c1c",
      };
    }
    if (drug.potency === 5 || drug.potency === 6) {
      return {
        accent: "#d97706",
        badgeBg: "#fffbeb",
        badgeBorder: "#fde68a",
        badgeColor: "#b45309",
      };
    }
    if (drug.potency === 7) {
      return {
        accent: "#0f766e",
        badgeBg: "#f0fdfa",
        badgeBorder: "#99f6e4",
        badgeColor: "#0f766e",
      };
    }
    if (drug.category === "ACNE_VIRAL") {
      return {
        accent: "#7c3aed",
        badgeBg: "#f5f3ff",
        badgeBorder: "#ddd6fe",
        badgeColor: "#6d28d9",
      };
    }
    return {
      accent: "#0284c7",
      badgeBg: "#f0f9ff",
      badgeBorder: "#bae6fd",
      badgeColor: "#0369a1",
    };
  };

  const buildEncyclopediaUrl = (drug) => {
    const q = encodeURIComponent(drug.searchQuery || drug.name);
    return `https://terms.naver.com/search.naver?query=${q}`;
  };

  const buildPhotoSearchUrl = (drug) => {
    const q = encodeURIComponent(`${drug.searchQuery || drug.name} 의약품`);
    return `https://search.naver.com/search.naver?where=image&query=${q}`;
  };

  return (
    <aside className="mg-drug-shell">
      <style>{`
        .mg-drug-shell {
          background: rgba(255, 255, 255, 0.96);
          border: 1px solid rgba(226, 232, 240, 0.95);
          border-radius: 18px;
          padding: 1.25rem;
          box-shadow: 0 6px 24px rgba(15, 23, 42, 0.045);
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
        }
        .mg-drug-hero {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #0b1f3a 0%, #0a3c6b 55%, #0d6b68 100%);
          border-radius: 14px;
          padding: 1.1rem 1.25rem;
          color: #ffffff;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.75rem;
          box-shadow: 0 8px 22px rgba(11, 31, 58, 0.14);
        }
        .mg-drug-hero::before {
          content: "";
          position: absolute;
          top: -50%;
          right: -8%;
          width: 220px;
          height: 220px;
          background: radial-gradient(circle, rgba(94, 234, 212, 0.22) 0%, transparent 70%);
          pointer-events: none;
        }
        .mg-drug-expand-btn {
          position: relative;
          z-index: 1;
          border: 1px solid rgba(255, 255, 255, 0.28);
          background: rgba(255, 255, 255, 0.14);
          color: #ffffff;
          border-radius: 9px;
          padding: 0.4rem 0.78rem;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          backdrop-filter: blur(6px);
          transition: background-color 0.15s ease, transform 0.14s ease;
        }
        .mg-drug-expand-btn:hover {
          background: rgba(255, 255, 255, 0.24);
          transform: translateY(-1px);
        }
        .mg-drug-search-input {
          width: 100%;
          box-sizing: border-box;
          padding: 0.58rem 2.1rem 0.58rem 2.15rem;
          border-radius: 11px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          font-size: 0.82rem;
          color: #0f172a;
          outline: none;
          transition: border-color 0.16s ease, box-shadow 0.18s ease, background-color 0.16s ease;
        }
        .mg-drug-search-input:hover {
          border-color: #5eead4;
        }
        .mg-drug-search-input:focus {
          background: #fcfffe;
          border-color: #0f766e;
          box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.16), 0 2px 8px rgba(15, 118, 110, 0.08);
        }
        .mg-drug-face-btn {
          border-radius: 10px;
          padding: 0.54rem 0.85rem;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: transform 0.14s ease, border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
        }
        .mg-drug-face-btn:hover {
          transform: translateY(-1px);
          border-color: #5eead4 !important;
          box-shadow: 0 4px 10px rgba(15, 118, 110, 0.12);
        }
        .mg-drug-cat-btn {
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          color: #475569;
          border-radius: 999px;
          padding: 0.3rem 0.72rem;
          font-size: 0.73rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.14s ease, border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
        }
        .mg-drug-cat-btn:hover {
          transform: translateY(-1px);
          border-color: #5eead4;
          color: #0f766e;
          background: #f0fdfa;
        }
        .mg-drug-cat-btn.active {
          border-color: transparent;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          box-shadow: 0 3px 10px rgba(15, 118, 110, 0.24);
        }
        .mg-drug-cat-btn.active:hover {
          color: #ffffff;
          filter: brightness(1.05);
        }
        .mg-drug-card {
          border-radius: 13px;
          padding: 0.84rem 0.94rem;
          transition: transform 0.16s ease, box-shadow 0.18s ease, border-color 0.16s ease;
          word-break: keep-all;
        }
        .mg-drug-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 22px rgba(15, 118, 110, 0.09) !important;
        }
        .mg-drug-add-btn {
          flex-shrink: 0;
          border-radius: 8px;
          padding: 0.28rem 0.62rem;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.14s ease, filter 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
        }
        .mg-drug-add-btn:hover {
          transform: translateY(-1px);
          border-color: #5eead4 !important;
          filter: brightness(1.03);
        }
        .mg-drug-toggle-detail {
          background: none;
          border: none;
          padding: 0;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          transition: color 0.14s ease;
        }
        .mg-drug-toggle-detail:hover {
          color: #0f766e !important;
        }
        .mg-drug-ext-link {
          font-size: 0.7rem;
          font-weight: 700;
          border-radius: 7px;
          padding: 0.2rem 0.5rem;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 0.2rem;
          transition: transform 0.14s ease, filter 0.14s ease, box-shadow 0.14s ease;
        }
        .mg-drug-ext-link:hover {
          transform: translateY(-1px);
          filter: brightness(0.97);
          box-shadow: 0 3px 8px rgba(15, 118, 110, 0.12);
        }
      `}</style>

      {/* 메디컬 틸 헤더 배너 */}
      <div className="mg-drug-hero">
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.3rem" }}>
            <span style={{ fontSize: "1.06rem", fontWeight: 800, color: "#ffffff", letterSpacing: "-0.01em" }}>
              💊 피부과 외용제 · 항히스타민 성분 백과사전
            </span>
            <span
              style={{
                fontSize: "0.69rem",
                fontWeight: 800,
                background: "rgba(94, 234, 212, 0.16)",
                color: "#5eead4",
                padding: "0.16rem 0.58rem",
                borderRadius: "999px",
                border: "1px solid rgba(94, 234, 212, 0.35)",
              }}
            >
              총 {DRUG_DETAIL_CATALOG.length}종 수록 · 오인 처방 방지
            </span>
          </div>
          <p style={{ margin: 0, fontSize: "0.79rem", color: "rgba(226, 232, 240, 0.9)", lineHeight: 1.48, wordBreak: "keep-all" }}>
            성분·스테로이드 등급, 제형 외형과 장단점·부작용을 대조하고 공식 실물 사진을 바로 확인할 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          className="mg-drug-expand-btn"
          onClick={() => {
            setExpandAll((prev) => !prev);
            setExpandedDrug("");
          }}
        >
          {expandAll ? "▲ 전체 상세 접기" : "▼ 전체 상세 펼치기"}
        </button>
      </div>

      {/* 검색창 + 얼굴 사용 가능 필터 바 */}
      <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center", flex: "1 1 280px" }}>
          <span
            style={{
              position: "absolute",
              left: "0.76rem",
              fontSize: "0.82rem",
              color: "#94a3b8",
              pointerEvents: "none",
            }}
          >
            🔍
          </span>
          <input
            type="text"
            className="mg-drug-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="약품명(에스로반·니조랄), 성분(타크로리무스), 증상(여드름·화상) 검색..."
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="검색어 지우기"
              style={{
                position: "absolute",
                right: "0.55rem",
                border: "none",
                background: "#e2e8f0",
                color: "#475569",
                borderRadius: "999px",
                width: "20px",
                height: "20px",
                fontSize: "0.68rem",
                fontWeight: 800,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✕
            </button>
          )}
        </div>

        <button
          type="button"
          className="mg-drug-face-btn"
          onClick={() => setOnlyFaceSafe((prev) => !prev)}
          style={{
            border: onlyFaceSafe ? "1.5px solid #0f766e" : "1px solid #cbd5e1",
            background: onlyFaceSafe ? "#f0fdfa" : "#ffffff",
            color: onlyFaceSafe ? "#0f766e" : "#475569",
          }}
        >
          {onlyFaceSafe ? "✓ 얼굴·민감부위 가능만 보는 중" : "😊 얼굴·민감부위 가능만 보기"}
        </button>
      </div>

      {/* 분류 필터 탭 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.38rem" }}>
        {[
          { id: "ALL", label: `전체 (${categoryCounts.ALL})` },
          { id: "STEROID", label: `스테로이드 (${categoryCounts.STEROID})` },
          { id: "NON_STEROID", label: `비스테로이드·보습 (${categoryCounts.NON_STEROID})` },
          { id: "ANTIFUNGAL", label: `항진균·지루성 (${categoryCounts.ANTIFUNGAL})` },
          { id: "WOUND_BURN", label: `상처·화상·항생 (${categoryCounts.WOUND_BURN})` },
          { id: "ACNE_VIRAL", label: `여드름·항바이러스 (${categoryCounts.ACNE_VIRAL})` },
          { id: "ORAL", label: `내복 항히스타민 (${categoryCounts.ORAL})` },
        ].map((tab) => {
          const active = selectedCat === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`mg-drug-cat-btn ${active ? "active" : ""}`}
              onClick={() => setSelectedCat(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 2열 의약품 상세 카드 그리드 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: "0.72rem",
          alignItems: "start",
        }}
      >
        {filteredDrugs.map((drug) => {
          const isSelected = isDrugMatched(drug.name);
          const isOpen = expandAll || isSelected || expandedDrug === drug.name;
          const contextWarn = getContextWarning(drug);
          const theme = getDrugTheme(drug);

          return (
            <div
              key={drug.name}
              className="mg-drug-card"
              style={{
                border: contextWarn
                  ? "1px solid #fca5a5"
                  : isSelected
                  ? "1.5px solid #5eead4"
                  : "1px solid #e2e8f0",
                borderLeft: `4px solid ${contextWarn ? "#dc2626" : isSelected ? "#0f766e" : theme.accent}`,
                background: contextWarn
                  ? "#fffafa"
                  : isSelected
                  ? "linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%)"
                  : "#ffffff",
                boxShadow: isOpen ? "0 4px 12px rgba(15, 118, 110, 0.06)" : "0 1px 3px rgba(15, 23, 42, 0.02)",
              }}
            >
              {/* 카드 상단 제목 & 담기 버튼 */}
              <div
                onClick={() => {
                  if (!expandAll) {
                    setExpandedDrug(isOpen && !isSelected ? "" : drug.name);
                  }
                }}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "0.45rem",
                  cursor: expandAll ? "default" : "pointer",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.38rem", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "#0f172a" }}>
                      {drug.name}
                    </span>
                    {isSelected && (
                      <span
                        style={{
                          fontSize: "0.65rem",
                          fontWeight: 800,
                          background: "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)",
                          color: "#ffffff",
                          padding: "0.08rem 0.46rem",
                          borderRadius: "999px",
                        }}
                      >
                        문진 선택됨
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: "0.64rem",
                        fontWeight: 700,
                        background: drug.safeForFace ? "#f0fdfa" : "#fff1f2",
                        color: drug.safeForFace ? "#0f766e" : "#be123c",
                        border: drug.safeForFace ? "1px solid #99f6e4" : "1px solid #fecdd3",
                        padding: "0.06rem 0.42rem",
                        borderRadius: "999px",
                      }}
                    >
                      {drug.safeForFace ? "안면부 가능" : "안면부 주의"}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.38rem", flexWrap: "wrap", marginTop: "0.28rem" }}>
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        background: theme.badgeBg,
                        color: theme.badgeColor,
                        border: `1px solid ${theme.badgeBorder}`,
                        padding: "0.1rem 0.46rem",
                        borderRadius: "6px",
                      }}
                    >
                      {drug.categoryLabel}
                    </span>
                    <span style={{ fontSize: "0.73rem", color: "#475569", fontWeight: 600 }}>
                      {drug.ingredient}
                    </span>
                  </div>

                  {/* 제형 · 생김새 안내 */}
                  <div
                    style={{
                      marginTop: "0.36rem",
                      fontSize: "0.72rem",
                      color: "#475569",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "7px",
                      padding: "0.24rem 0.52rem",
                    }}
                  >
                    📦 <strong>제형·외형:</strong> {drug.appearance}
                  </div>
                </div>

                {onToggleMed && (
                  <button
                    type="button"
                    className="mg-drug-add-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleMed(drug.name);
                    }}
                    style={{
                      border: isSelected ? "none" : "1px solid #cbd5e1",
                      background: isSelected
                        ? "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)"
                        : "#ffffff",
                      color: isSelected ? "#ffffff" : "#334155",
                      boxShadow: isSelected ? "0 3px 8px rgba(15, 118, 110, 0.24)" : "none",
                    }}
                  >
                    {isSelected ? "✓ 담김" : "+ 담기"}
                  </button>
                )}
              </div>

              {/* 실시간 부위·증상 충돌 경고 */}
              {contextWarn && (
                <div
                  style={{
                    marginTop: "0.48rem",
                    padding: "0.42rem 0.58rem",
                    borderRadius: "8px",
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#b91c1c",
                    lineHeight: 1.4,
                  }}
                >
                  {contextWarn}
                </div>
              )}

              {/* 하단 액션 바: 상세 토글 + 공식 실물 사진 링크 */}
              <div
                style={{
                  marginTop: "0.5rem",
                  paddingTop: "0.44rem",
                  borderTop: "1px dashed #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.4rem",
                }}
              >
                {!expandAll ? (
                  <button
                    type="button"
                    className="mg-drug-toggle-detail"
                    onClick={() => setExpandedDrug(isOpen && !isSelected ? "" : drug.name)}
                    style={{
                      color: isOpen ? "#0f766e" : "#475569",
                    }}
                  >
                    {isOpen ? "▴ 장단점 · 주의사항 접기" : "▾ 장단점 · 부작용 · 오인 주의 보기"}
                  </button>
                ) : (
                  <span style={{ fontSize: "0.7rem", color: "#0f766e", fontWeight: 700 }}>
                    상세 정보 표시 중
                  </span>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: "0.34rem", flexWrap: "wrap" }}>
                  <a
                    href={buildEncyclopediaUrl(drug)}
                    target="_blank"
                    rel="noreferrer"
                    className="mg-drug-ext-link"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      color: "#475569",
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    📖 백과 정보 ↗
                  </a>

                  <a
                    href={buildPhotoSearchUrl(drug)}
                    target="_blank"
                    rel="noreferrer"
                    className="mg-drug-ext-link"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      color: "#0f766e",
                      background: "#f0fdfa",
                      border: "1px solid #99f6e4",
                    }}
                  >
                    🖼️ 실물 사진 ↗
                  </a>
                </div>
              </div>

              {/* 상세 내용 (장점 / 단점 / 부작용 / 오인 처방 주의) */}
              {isOpen && (
                <div style={{ marginTop: "0.58rem", display: "flex", flexDirection: "column", gap: "0.38rem", fontSize: "0.74rem", lineHeight: 1.46 }}>
                  <div style={{ background: "#f0fdfa", border: "1px solid #ccfbf1", padding: "0.42rem 0.58rem", borderRadius: "8px", color: "#115e59" }}>
                    <strong>✅ 장점:</strong> {drug.pros}
                  </div>
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "0.42rem 0.58rem", borderRadius: "8px", color: "#334155" }}>
                    <strong>⚖️ 단점:</strong> {drug.cons}
                  </div>
                  <div style={{ background: "#fffbeb", border: "1px solid #fde68a", padding: "0.42rem 0.58rem", borderRadius: "8px", color: "#92400e" }}>
                    <strong>⚠️ 주요 부작용:</strong> {drug.sideEffects}
                  </div>
                  <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: "0.42rem 0.58rem", borderRadius: "8px", color: "#991b1b" }}>
                    <strong>🚫 오인 처방·오남용 주의:</strong> {drug.misuseWarning}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredDrugs.length === 0 && (
          <div
            style={{
              gridColumn: "1 / -1",
              textAlign: "center",
              padding: "1.8rem 0.8rem",
              fontSize: "0.82rem",
              color: "#64748b",
              background: "#f8fafc",
              border: "1px dashed #cbd5e1",
              borderRadius: "12px",
            }}
          >
            <div style={{ marginBottom: "0.6rem" }}>
              검색 조건과 일치하는 의약품이 없습니다. 필터를 초기화하거나 다른 성분명으로 검색해 보세요.
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedCat("ALL");
                setOnlyFaceSafe(false);
              }}
              style={{
                border: "1px solid #99f6e4",
                background: "#f0fdfa",
                color: "#0f766e",
                borderRadius: "8px",
                padding: "0.34rem 0.78rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ↺ 검색·필터 초기화
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
