export default function AppFooter() {
  return (
    <footer
      className="no-print"
      style={{
        marginTop: "2.25rem",
        padding: "1.5rem 1.25rem 4.8rem 1.25rem",
        background: "#ffffff",
        borderTop: "1px solid #e2e8f0",
        color: "#475569",
        fontSize: "0.82rem",
        lineHeight: 1.6,
        wordBreak: "keep-all",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          maxWidth: "1440px",
          margin: "0 auto",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "1.1rem",
        }}
      >
        {/* 좌측 브랜드 및 의료 면책 안내 */}
        <div style={{ flex: "1 1 420px", minWidth: 0, maxWidth: "740px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
            <strong style={{ color: "#0f172a", fontSize: "0.9rem" }}>
              🩺 MediGuide AI · 설명 가능한(XAI) 피부 병변 스크리닝 & 식약처 DUR 맞춤형 복약 가이드
            </strong>
          </div>
          <p style={{ margin: "0.4rem 0 0 0", color: "#64748b", fontSize: "0.79rem", lineHeight: 1.55 }}>
            ⚠️ <strong style={{ color: "#475569" }}>의료 면책 안내:</strong> 본 시스템의 AI 분석 및 복약 가이드는 환자의 이해와 의료진 상담을 돕기 위한 임상 의사결정 보조(CDSS) 참고 자료이며, 의사의 전문적인 의학적 진단이나 처방을 대체할 수 없습니다.
          </p>
        </div>

        {/* 우측 핵심 엔진 배지 및 시스템 표기 */}
        <div
          style={{
            flex: "1 1 280px",
            minWidth: 0,
            maxWidth: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "0.55rem",
          }}
        >
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", maxWidth: "100%" }}>
            <span
              style={{
                background: "#eff6ff",
                color: "#0d6efd",
                border: "1px solid #dbeafe",
                padding: "0.24rem 0.6rem",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.73rem",
              }}
            >
              AI 병변 시각화 (Grad-CAM)
            </span>
            <span
              style={{
                background: "#f0fdf4",
                color: "#15803d",
                border: "1px solid #bbf7d0",
                padding: "0.24rem 0.6rem",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.73rem",
              }}
            >
              식약처 의약품 안전 검증
            </span>
            <span
              style={{
                background: "#fefce8",
                color: "#a16207",
                border: "1px solid #fde68a",
                padding: "0.24rem 0.6rem",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.73rem",
              }}
            >
              연고 적정량 계산기
            </span>
          </div>

          <span style={{ fontSize: "0.72rem", color: "#94a3b8", lineHeight: 1.4 }}>
            © 2026 MediGuide AI · Clinical Decision Support System
          </span>
        </div>
      </div>
    </footer>
  );
}