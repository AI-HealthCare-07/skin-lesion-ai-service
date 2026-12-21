export default function AppFooter() {
  const isMobileScreen =
    typeof window !== "undefined" &&
    (window.innerWidth <= 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  return (
    <footer
      className="no-print"
      style={{
        marginTop: "2.6rem",
        padding: "1.75rem 1.25rem 5.2rem 1.25rem",
        background: "linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, #f0fdfa 100%)",
        borderTop: "1px solid #ccfbf1",
        color: "#475569",
        fontSize: "0.82rem",
        lineHeight: 1.6,
        wordBreak: "keep-all",
        boxSizing: "border-box",
      }}
    >
      <style>{`
        .mg-footer-pill {
          padding: 0.25rem 0.66rem;
          border-radius: 999px;
          font-weight: 700;
          font-size: 0.72rem;
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          transition: transform 0.14s ease, box-shadow 0.15s ease;
        }
        .mg-footer-pill:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(15, 118, 110, 0.1);
        }
        .mg-footer-link {
          color: #0f766e;
          background: #ffffff;
          border: 1px solid #99f6e4;
          border-radius: 8px;
          padding: 0.26rem 0.62rem;
          font-size: 0.73rem;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          transition: transform 0.14s ease, background-color 0.15s ease, border-color 0.15s ease;
        }
        .mg-footer-link:hover {
          transform: translateY(-1px);
          background: #ccfbf1;
          border-color: #5eead4;
        }
      `}</style>

      <div
        style={{
          maxWidth: "1380px",
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          gap: "1.05rem",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "1.2rem",
          }}
        >
          {/* 좌측 브랜드 및 의료 면책 안내 */}
          <div style={{ flex: "1 1 440px", minWidth: 0, maxWidth: "760px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
              <span
                style={{
                  width: "29px",
                  height: "29px",
                  borderRadius: "9px",
                  background: "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.9rem",
                  boxShadow: "0 3px 9px rgba(15, 118, 110, 0.24)",
                  flexShrink: 0,
                }}
              >
                🩺
              </span>
              <strong style={{ color: "#0f172a", fontSize: "0.95rem", letterSpacing: "-0.01em" }}>
                MediGuide <span style={{ color: "#0f766e" }}>AI</span>
              </strong>
              <span
                style={{
                  fontSize: "0.66rem",
                  fontWeight: 800,
                  color: "#0f766e",
                  background: "#ffffff",
                  border: "1px solid #99f6e4",
                  padding: "0.08rem 0.48rem",
                  borderRadius: "999px",
                }}
              >
                CDSS
              </span>
              <span style={{ color: "#475569", fontSize: "0.78rem", fontWeight: 600 }}>
                설명 가능한(XAI) 피부 병변 스크리닝 · 식약처 DUR 맞춤형 복약 가이드
              </span>
            </div>

            <p
              style={{
                margin: "0.65rem 0 0 0",
                padding: "0.62rem 0.82rem",
                background: "#ffffff",
                border: "1px solid #ccfbf1",
                borderLeft: "3.5px solid #0f766e",
                borderRadius: "10px",
                color: "#475569",
                fontSize: "0.77rem",
                lineHeight: 1.55,
                boxShadow: "0 2px 8px rgba(15, 23, 42, 0.025)",
              }}
            >
              ⚠️ <strong style={{ color: "#0f172a" }}>의료 면책 안내:</strong> 본 시스템의 AI 분석 및 복약 가이드는 환자의 이해와 의료진 상담을 돕기 위한 임상 의사결정 보조(CDSS) 참고 자료이며, 의사의 전문적인 의학적 진단이나 처방을 대체할 수 없습니다.
            </p>
          </div>

          {/* 우측 핵심 엔진 배지 및 상단 이동 */}
          <div
            style={{
              flex: "1 1 300px",
              minWidth: 0,
              maxWidth: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "0.65rem",
            }}
          >
            <div style={{ display: "flex", gap: "0.42rem", flexWrap: "wrap", maxWidth: "100%" }}>
              <span
                className="mg-footer-pill"
                style={{
                  background: "#f0f9ff",
                  color: "#0369a1",
                  border: "1px solid #bae6fd",
                }}
              >
                🔬 AI 병변 시각화 (Grad-CAM)
              </span>
              <span
                className="mg-footer-pill"
                style={{
                  background: "#ffffff",
                  color: "#0f766e",
                  border: "1px solid #99f6e4",
                }}
              >
                🛡️ 식약처 의약품 안전 검증
              </span>
              <span
                className="mg-footer-pill"
                style={{
                  background: "#ffffff",
                  color: "#115e59",
                  border: "1px solid #ccfbf1",
                }}
              >
                📏 FTU 연고 적정량 계산기
              </span>
              <span
                className="mg-footer-pill"
                style={{
                  background: "#f8fafc",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                }}
              >
                🔒 민감 건강정보 비영구 세션 보호
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                              <a
                href={isMobileScreen ? "https://www.e-gen.or.kr/" : "https://www.pharm114.or.kr/"}
                target="_blank"
                rel="noreferrer"
                className="mg-footer-link"
              >
                🏥 휴일지킴이약국 찾기 ↗
              </a>



              <button
                type="button"
                className="mg-footer-link"
                onClick={handleScrollTop}
              >
                ↑ 맨 위로
              </button>
            </div>
          </div>
        </div>

        {/* 하단 응급 · 보건 상담 안내 및 저작권 바 */}
        <div
          style={{
            paddingTop: "0.75rem",
            borderTop: "1px dashed #99f6e4",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.55rem",
            fontSize: "0.73rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", color: "#475569" }}>
            <span style={{ fontWeight: 700, color: "#b91c1c" }}>🚨 응급환자 119</span>
            <span style={{ color: "#cbd5e1" }}>|</span>
            <span style={{ fontWeight: 700, color: "#0f766e" }}>📞 보건복지상담 129</span>
            <span style={{ color: "#cbd5e1" }}>|</span>
            <span>💊 의약품 부작용 신고 1644-6223</span>
          </div>

          <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
            © 2026 MediGuide AI · Clinical Decision Support System
          </span>
        </div>
      </div>
    </footer>
  );
}
