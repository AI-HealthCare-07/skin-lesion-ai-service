import React, { useState } from "react";

const RED_FLAG_RULES = [
  {
    keywords: ["고열", "발열", "오한", "열감"],
    tag: "전신 감염 의심",
    label: "전신 발열·오한 동반 (봉와직염·전신 감염 의심)",
  },
  {
    keywords: ["수포", "물집", "화상", "벗겨짐", "표피박리"],
    tag: "수포·박리 위험",
    label: "광범위 수포·피부 박리 (중증 약물발진·화상·수포성 질환 의심)",
  },
  {
    keywords: ["점막", "입술", "구강", "눈 주위", "결막"],
    tag: "점막 침범 주의",
    label: "점막(입술·눈·구강) 침범 소견 (SJS/TEN 감별 필요)",
  },
  {
    keywords: ["호흡곤란", "숨이", "어지럼", "입술 부종", "목 부음"],
    tag: "응급 기도·부종",
    label: "급성 혈관부종·아나필락시스 위험 징후",
  },
  {
    keywords: ["고름", "농포", "악취", "괴사", "심한 진물"],
    tag: "2차 감염 의심",
    label: "2차 세균 감염 또는 조직 괴사 의심",
  },
];

export default function EmergencyTriageBanner({ symptoms = "", userMemo = "", painScore = 0 }) {
  const [copiedAlert, setCopiedAlert] = useState(false);

  const combinedText = `${symptoms} ${userMemo}`;
  const matchedFlags = RED_FLAG_RULES.filter((rule) =>
    rule.keywords.some((kw) => combinedText.includes(kw))
  );

  const pScore = Number(painScore) || 0;
  if (pScore >= 8) {
    matchedFlags.push({
      tag: `통증 ${pScore}/10점`,
      label: `극심한 통증 지수 (${pScore}/10점) · 단순 소양증을 넘어선 급성 염증·대상포진 등 감별 필요`,
    });
  }

  if (matchedFlags.length === 0) return null;

  const handleCopyAlertSummary = async () => {
    if (!navigator.clipboard) return;
    try {
      const summaryLines = [
        "[MediGuide AI 응급 트리아제 감지 요약]",
        ...matchedFlags.map((f, idx) => `${idx + 1}. ${f.label}`),
        "※ 자가 스테로이드 연고 도포 중단 후 전문의 진료 필요",
      ].join("\n");
      await navigator.clipboard.writeText(summaryLines);
      setCopiedAlert(true);
      window.setTimeout(() => setCopiedAlert(false), 2000);
    } catch (err) {
      console.error("응급 요약 복사 실패:", err);
    }
  };

  return (
    <div className="mg-triage-banner">
      <style>{`
        @keyframes mgTriagePulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(1.22); }
        }
        .mg-triage-banner {
          background: linear-gradient(135deg, #fff5f5 0%, #fef2f2 62%, #ffffff 100%);
          border: 1.5px solid #fca5a5;
          border-left: 6px solid #dc2626;
          border-radius: 15px;
          padding: 1.05rem 1.2rem;
          margin-bottom: 1rem;
          color: #7f1d1d;
          box-shadow: 0 8px 22px rgba(220, 38, 38, 0.13);
          word-break: keep-all;
        }
        .mg-triage-pulse-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #dc2626;
          display: inline-block;
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.22);
          animation: mgTriagePulse 1.4s infinite ease-in-out;
          flex-shrink: 0;
        }
        .mg-triage-action-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          border-radius: 9px;
          padding: 0.38rem 0.74rem;
          font-size: 0.77rem;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
        }
        .mg-triage-action-btn:hover {
          transform: translateY(-1.5px);
          filter: brightness(1.04);
        }
        .mg-triage-action-btn.er {
          border: none;
          background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(220, 38, 38, 0.26);
        }
        .mg-triage-action-btn.derm {
          border: 1px solid #fecaca;
          background: #ffffff;
          color: #b91c1c;
        }
        .mg-triage-action-btn.derm:hover {
          background: #fee2e2;
        }
        .mg-triage-action-btn.copy {
          border: 1px solid #fecaca;
          background: #fffafa;
          color: #991b1b;
        }
        .mg-triage-action-btn.copy.copied {
          border-color: #86efac;
          background: #f0fdf4;
          color: #15803d;
        }
        .mg-triage-flag-list {
          display: flex;
          flex-direction: column;
          gap: 0.42rem;
          margin: 0.72rem 0;
        }
        .mg-triage-flag-item {
          background: #ffffff;
          border: 1px solid #fecaca;
          border-radius: 10px;
          padding: 0.5rem 0.74rem;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.45rem;
          font-size: 0.84rem;
          font-weight: 700;
          color: #7f1d1d;
          box-shadow: 0 2px 6px rgba(220, 38, 38, 0.04);
        }
        .mg-triage-steps {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
          gap: 0.45rem;
          margin-top: 0.65rem;
        }
        .mg-triage-step-box {
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid #fecaca;
          border-radius: 9px;
          padding: 0.42rem 0.62rem;
          font-size: 0.74rem;
          color: #991b1b;
          line-height: 1.4;
        }
        @media print {
          .mg-triage-banner {
            box-shadow: none !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* 상단 경보 헤더 및 응급 액션 바 */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.6rem" }}>
        <div style={{ flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.42rem", flexWrap: "wrap", marginBottom: "0.32rem" }}>
            <span className="mg-triage-pulse-dot" />
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 800,
                color: "#b91c1c",
                background: "#fee2e2",
                border: "1px solid #fecaca",
                padding: "0.14rem 0.56rem",
                borderRadius: "999px",
              }}
            >
              긴급 트리아제 경보 ({matchedFlags.length}건 감지) · 응급 119 / 보건복지콜 129
            </span>
          </div>
          <strong style={{ fontSize: "1.02rem", color: "#991b1b", lineHeight: 1.38, display: "block" }}>
            🚨 즉시 전문의 또는 응급 의료기관 내원이 필요합니다
          </strong>
        </div>

        <div className="no-print" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
          <button
            type="button"
            className={`mg-triage-action-btn copy${copiedAlert ? " copied" : ""}`}
            onClick={handleCopyAlertSummary}
          >
            {copiedAlert ? "✓ 징후 복사됨" : "📋 위험 징후 복사"}
          </button>
          <a
            href="https://map.naver.com/p/search/피부과"
            target="_blank"
            rel="noreferrer"
            className="mg-triage-action-btn derm"
          >
            🏥 가까운 피부과
          </a>
          <a
            href="https://map.naver.com/p/search/응급실"
            target="_blank"
            rel="noreferrer"
            className="mg-triage-action-btn er"
          >
            🚑 가까운 응급실 찾기
          </a>
        </div>
      </div>

      {/* 감지된 레드플래그 항목 카드 리스트 */}
      <div className="mg-triage-flag-list">
        {matchedFlags.map((f, idx) => (
          <div key={idx} className="mg-triage-flag-item">
            <span
              style={{
                fontSize: "0.69rem",
                fontWeight: 800,
                color: "#ffffff",
                background: "#dc2626",
                padding: "0.12rem 0.48rem",
                borderRadius: "999px",
                flexShrink: 0,
              }}
            >
              {f.tag || "위험 징후"}
            </span>
            <span style={{ lineHeight: 1.4 }}>{f.label}</span>
          </div>
        ))}
      </div>

      {/* 즉시 대처 3단계 안내 */}
      <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#991b1b" }}>
        ※ 레드플래그(위험 징후)가 감지된 상태에서는 자가 연고 도포나 경과 관찰을 중단하고 즉시 병원을 방문하세요.
      </div>

      <div className="mg-triage-steps">
        <div className="mg-triage-step-box">
          <strong>1. 연고 도포 즉시 중단</strong> · 스테로이드·자극성 외용제 사용 멈추기
        </div>
        <div className="mg-triage-step-box">
          <strong>2. 수포 · 환부 멸균 보호</strong> · 물집을 터뜨리지 않고 깨끗한 거즈 보호
        </div>
        <div className="mg-triage-step-box">
          <strong>3. 사용 약물 · 리포트 지참</strong> · 바르던 연고와 PDF 리포트 의료진 제시
        </div>
      </div>
    </div>
  );
}
