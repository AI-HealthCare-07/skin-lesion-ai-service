export default function AppFooter() {
  return (
    <footer
      className="no-print"
      style={{
        marginTop: "2.5rem",
        padding: "1.65rem 1.25rem 4.8rem 1.25rem",
        background: "linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, #f8fafc 100%)",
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
          maxWidth: "1380px",
          margin: "0 auto",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "1.2rem",
        }}
      >
        {/* 좌측 브랜드 및 의료 면책 안내 */}
        <div style={{ flex: "1 1 420px", minWidth: 0, maxWidth: "740px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
            <span
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.88rem",
                boxShadow: "0 3px 8px rgba(15, 118, 110, 0.22)",
                flexShrink: 0,
              }}
            >
              🩺
            </span>
            <strong style={{ color: "#0f172a", fontSize: "0.92rem", letterSpacing: "-0.01em" }}>
              MediGuide <span style={{ color: "#0d6efd" }}>AI</span>
            </strong>
            <span
              style={{
                fontSize: "0.66rem",
                fontWeight: 800,
                color: "#0f766e",
                background: "#f0fdfa",
                border: "1px solid #99f6e4",
                padding: "0.08rem 0.45rem",
                borderRadius: "999px",
              }}
            >
              CDSS
            </span>
            <span style={{ color: "#64748b", fontSize: "0.78rem", fontWeight: 600 }}>
              설명 가능한(XAI) 피부 병변 스크리닝 · 식약처 DUR 맞춤형 복약 가이드
            </span>
          </div>

          <p
            style={{
              margin: "0.6rem 0 0 0",
              padding: "0.58rem 0.78rem",
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderLeft: "3px solid #0f766e",
              borderRadius: "9px",
              color: "#64748b",
              fontSize: "0.77rem",
              lineHeight: 1.55,
            }}
          >
            ⚠️ <strong style={{ color: "#334155" }}>의료 면책 안내:</strong> 본 시스템의 AI 분석 및 복약 가이드는 환자의 이해와 의료진 상담을 돕기 위한 임상 의사결정 보조(CDSS) 참고 자료이며, 의사의 전문적인 의학적 진단이나 처방을 대체할 수 없습니다.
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
            gap: "0.6rem",
          }}
        >
          <div style={{ display: "flex", gap: "0.42rem", flexWrap: "wrap", maxWidth: "100%" }}>
            <span
              style={{
                background: "#eff6ff",
                color: "#0d6efd",
                border: "1px solid #bfdbfe",
                padding: "0.24rem 0.64rem",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.72rem",
              }}
            >
              🔬 AI 병변 시각화 (Grad-CAM)
            </span>
            <span
              style={{
                background: "#f0fdfa",
                color: "#0f766e",
                border: "1px solid #99f6e4",
                padding: "0.24rem 0.64rem",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.72rem",
              }}
            >
              🛡️ 식약처 의약품 안전 검증
            </span>
            <span
              style={{
                background: "#f8fafc",
                color: "#334155",
                border: "1px solid #cbd5e1",
                padding: "0.24rem 0.64rem",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.72rem",
              }}
            >
              📏 FTU 연고 적정량 계산기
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
