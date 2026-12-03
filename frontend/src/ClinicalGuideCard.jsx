import { useState } from "react";

const TARGET_DISEASES = [
  { name: "지루성 피부염", tag: "피지·각질", desc: "두피·안면부 홍반과 노란 인설 동반" },
  { name: "아토피 피부염", tag: "만성·소양", desc: "극심한 가려움과 건조·태선화 병변" },
  { name: "접촉성 피부염", tag: "자극·알레르기", desc: "외부 물질 노출 부위 국소 발진·수포" },
  { name: "건선", tag: "은백색 인설", desc: "경계가 뚜렷한 붉은 판과 두꺼운 각질" },
  { name: "표재성 진균 감염", tag: "백선·칸디다", desc: "고리 모양 경계 확장 및 습윤 부위 병변" },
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

const normalizeSources = (raw) => {
  if (!raw || !Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (typeof item === "string") {
        return { title: `임상 참고 문헌 ${idx + 1}`, detail: item, url: "" };
      }
      if (item && typeof item === "object") {
        return {
          title: item.title || item.source || item.doc_name || `임상 참고 문헌 ${idx + 1}`,
          detail: item.snippet || item.content || item.summary || item.text || "",
          url: item.url || item.link || "",
        };
      }
      return null;
    })
    .filter((x) => x && (x.title || x.detail));
};

export default function ClinicalGuideCard({
  lifestyleAdvice,
  doctorQuestions,
  ragReferences,
}) {
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const adviceList = normalizeTextList(lifestyleAdvice);
  const questionList = normalizeTextList(doctorQuestions);
  const sourceList = normalizeSources(ragReferences);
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
      <div className="card" style={{ padding: "1.4rem 1.6rem", marginTop: "1.1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.4rem" }}>
          <strong style={{ fontSize: "0.96rem", color: "#0f172a" }}>
            🩺 AI 스크리닝 주요 분석 범위 (5대 피부 질환)
          </strong>
          <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#0a4296", background: "#eff6ff", padding: "0.2rem 0.6rem", borderRadius: "999px" }}>
            ResNet50 멀티모달 분류
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.6rem", marginBottom: "1rem" }}>
          {TARGET_DISEASES.map((item) => (
            <div
              key={item.name}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "0.7rem 0.85rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.2rem" }}>
                <strong style={{ fontSize: "0.84rem", color: "#1e293b" }}>{item.name}</strong>
                <span style={{ fontSize: "0.68rem", color: "#0d6efd", fontWeight: 700 }}>{item.tag}</span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.4 }}>{item.desc}</div>
            </div>
          ))}
        </div>

        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.95rem", wordBreak: "keep-all" }}>
      {/* 1. 맞춤형 일상 피부·생활 관리 수칙 */}
      {adviceList.length > 0 && (
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "1rem 1.1rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.65rem" }}>
            <strong style={{ fontSize: "0.94rem", color: "#0f172a" }}>
              🌿 맞춤형 일상 피부 · 생활 관리 수칙
            </strong>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#15803d", background: "#dcfce7", border: "1px solid #bbf7d0", borderRadius: "999px", padding: "0.16rem 0.55rem" }}>
              환부 · 증상 맞춤 가이드
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.55rem" }}>
            {adviceList.map((advice, idx) => (
              <div
                key={idx}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "0.72rem 0.85rem",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.55rem",
                  fontSize: "0.84rem",
                  color: "#334155",
                  lineHeight: 1.5,
                }}
              >
                <span
                  style={{
                    flexShrink: 0,
                    width: "20px",
                    height: "20px",
                    borderRadius: "999px",
                    background: "#eff6ff",
                    color: "#0d6efd",
                    fontSize: "0.73rem",
                    fontWeight: 800,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: "0.12rem",
                  }}
                >
                  {idx + 1}
                </span>
                <span>{advice}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. 피부과 진료 시 의료진 질문 체크리스트 */}
      {questionList.length > 0 && (
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: "12px",
            padding: "1rem 1.1rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.65rem" }}>
            <div>
              <strong style={{ fontSize: "0.94rem", color: "#0a4296", display: "block" }}>
                🩺 병원 진료 시 의사에게 물어볼 핵심 질문
              </strong>
              <span style={{ fontSize: "0.76rem", color: "#475569" }}>
                진료실 방문 전 메모장에 복사해 두면 짧은 진료 시간에도 빠짐없이 상담할 수 있습니다.
              </span>
            </div>

            <button
              type="button"
              className="no-print"
              onClick={handleCopyQuestions}
              style={{
                border: "1px solid #93c5fd",
                background: "#ffffff",
                color: copiedQuestions ? "#15803d" : "#0d6efd",
                borderRadius: "8px",
                padding: "0.32rem 0.68rem",
                fontSize: "0.76rem",
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {copiedQuestions ? "✓ 질문 복사 완료" : "📋 질문 전체 복사"}
            </button>
          </div>

          <ul style={{ margin: 0, paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.38rem", fontSize: "0.85rem", color: "#1e293b", lineHeight: 1.55 }}>
            {questionList.map((q, idx) => (
              <li key={idx}>
                <strong>Q{idx + 1}.</strong> {q}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 3. 의학적 근거 출처 (화면에서는 깔끔히 접히고 PDF 인쇄 시 자동 펼침) */}
      {sourceList.length > 0 && (
        <details
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "0.75rem 0.95rem",
          }}
        >
          <summary style={{ cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, color: "#334155" }}>
            📚 의학적 근거 및 식약처·임상 가이드 출처 보기 ({sourceList.length}건)
          </summary>
          <div style={{ marginTop: "0.65rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            {sourceList.map((src, idx) => (
              <div
                key={idx}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "0.6rem 0.75rem",
                  fontSize: "0.79rem",
                  color: "#475569",
                  lineHeight: 1.48,
                }}
              >
                <strong style={{ color: "#0f172a", display: "block", marginBottom: "0.15rem" }}>
                  • {src.title}
                </strong>
                {src.detail && <div>{src.detail}</div>}
                {src.url && (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "#0d6efd", fontSize: "0.74rem", display: "inline-block", marginTop: "0.2rem" }}
                  >
                    원문 참고 링크 열기 ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* 4. 레드플래그 응급 주의 안내 */}
      <div
        style={{
          background: "#fef2f2",
          border: "1px solid #fecaca",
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