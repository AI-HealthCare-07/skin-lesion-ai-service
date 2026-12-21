import React, { useState } from "react";
import { BODY_PART_LABELS, TRIAGE_LABELS, isCompletedHistoryItem } from "./intakeHelpers";

function parseUtcTimestamp(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  if (!str) return null;
  const normalized = str.includes("T") ? str : str.replace(" ", "T");
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const date = new Date(hasTimezone ? normalized : `${normalized}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatKstDateTime(raw, short = false) {
  const date = parseUtcTimestamp(raw);
  if (!date) return String(raw || "");
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const yyyy = kst.getUTCFullYear();
  const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const min = String(kst.getUTCMinutes()).padStart(2, "0");
  return short ? `${mm}-${dd} ${hh}:${min}` : `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export default function HistoryDashboard({
  historyList,
  loadingHistory,
  onFetchHistory,
  onStartNewAnalysis,
  onSelectHistoryItem,
  onDeleteHistoryItem,
  onReanalyzeFromHistory,
  compareIds,
  onToggleCompare,
  onClearCompare,
}) {
  const [historyOnlyCompleted, setHistoryOnlyCompleted] = useState(true);
  const [historyBodyFilter, setHistoryBodyFilter] = useState("ALL");
  const [historySearch, setHistorySearch] = useState("");
  const [historySortBy, setHistorySortBy] = useState("newest");
  const [historyVisibleCount, setHistoryVisibleCount] = useState(6);

  const completedHistoryList = historyList.filter(isCompletedHistoryItem);
  const availableBodyParts = (() => {
    const seenLabels = new Set();
    const keys = [
      ...Object.keys(BODY_PART_LABELS),
      ...historyList.map((h) => h.body_part).filter(Boolean),
    ];
    return keys.filter((bp) => {
      const label = BODY_PART_LABELS[bp] || bp;
      if (seenLabels.has(label)) return false;
      seenLabels.add(label);
      return true;
    });
  })();

  const mostFrequentBodyPart = (() => {
    const targetList = completedHistoryList.length > 0 ? completedHistoryList : historyList;
    if (targetList.length === 0) return "-";
    const counts = {};
    targetList.forEach((item) => {
      if (item.body_part) {
        counts[item.body_part] = (counts[item.body_part] || 0) + 1;
      }
    });
    const topKey = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    return topKey ? `${BODY_PART_LABELS[topKey] || topKey} (${counts[topKey]}회)` : "-";
  })();

  const recentTrendItems = [...completedHistoryList].slice(0, 6).reverse();

  const filteredHistoryList = historyList
    .filter((item) => {
      if (historyOnlyCompleted && !isCompletedHistoryItem(item)) return false;
      if (historyBodyFilter !== "ALL") {
        const itemLabel = BODY_PART_LABELS[item.body_part] || item.body_part;
        const filterLabel = BODY_PART_LABELS[historyBodyFilter] || historyBodyFilter;
        if (itemLabel !== filterLabel) return false;
      }
      if (historySearch.trim()) {
        const kw = historySearch.trim().toLowerCase();
        const diseaseText = String(item.primary_disease_name || "").toLowerCase();
        const symptomText = (item.symptoms || []).join(", ").toLowerCase();
        if (!diseaseText.includes(kw) && !symptomText.includes(kw)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (historySortBy === "severity") {
        const scoreA = Math.max(Number(a.itch_score || 0), Number(a.pain_score || 0));
        const scoreB = Math.max(Number(b.itch_score || 0), Number(b.pain_score || 0));
        if (scoreB !== scoreA) return scoreB - scoreA;
      }
      const ta = parseUtcTimestamp(a.created_at)?.getTime() || 0;
      const tb = parseUtcTimestamp(b.created_at)?.getTime() || 0;
      return tb - ta;
    });

  const visibleHistoryList = filteredHistoryList.slice(0, historyVisibleCount);
  const hasActiveFilter = historyBodyFilter !== "ALL" || historySearch.trim() !== "" || historySortBy !== "newest";

  const comparedPair = (() => {
    if (compareIds.length !== 2) return null;
    const found = compareIds
      .map((id) => historyList.find((h) => h.record_id === id))
      .filter(Boolean);
    if (found.length !== 2) return null;
    const sorted = [...found].sort((a, b) => {
      const ta = parseUtcTimestamp(a.created_at)?.getTime() || 0;
      const tb = parseUtcTimestamp(b.created_at)?.getTime() || 0;
      return ta - tb;
    });
    return { before: sorted[0], after: sorted[1] };
  })();

  return (
    <main style={{ width: "100%", maxWidth: "1280px", margin: "1.25rem auto", padding: "0 0.85rem" }}>
      <div className="card" style={{ padding: "1.25rem", wordBreak: "keep-all" }}>
        <style>{`
          .mg-hist-hero {
            position: relative;
            overflow: hidden;
            background: linear-gradient(135deg, #0b1f3a 0%, #0a3c6b 55%, #0d6b68 100%);
            border-radius: 15px;
            padding: 1.25rem 1.4rem;
            margin-bottom: 1rem;
            color: #ffffff;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 0.85rem;
            box-shadow: 0 10px 26px rgba(11, 31, 58, 0.15);
            word-break: keep-all;
          }
          .mg-hist-hero::before {
            content: "";
            position: absolute;
            top: -50%;
            right: -8%;
            width: 240px;
            height: 240px;
            background: radial-gradient(circle, rgba(94, 234, 212, 0.24) 0%, transparent 70%);
            pointer-events: none;
          }
          .mg-hist-hero-btn {
            position: relative;
            z-index: 1;
            border: 1px solid rgba(255, 255, 255, 0.28);
            background: rgba(255, 255, 255, 0.14);
            color: #ffffff;
            border-radius: 9px;
            padding: 0.44rem 0.84rem;
            font-size: 0.78rem;
            font-weight: 700;
            cursor: pointer;
            backdrop-filter: blur(6px);
            transition: background-color 0.15s ease, transform 0.14s ease;
          }
          .mg-hist-hero-btn:hover {
            background: rgba(255, 255, 255, 0.24);
            transform: translateY(-1px);
          }
          .mg-hist-hero-btn.primary {
            border: none;
            background: linear-gradient(135deg, #38bdf8 0%, #2dd4bf 100%);
            color: #082f49;
            font-weight: 800;
            box-shadow: 0 4px 14px rgba(45, 212, 191, 0.28);
          }
          .mg-hist-hero-btn.primary:hover {
            filter: brightness(1.05);
          }
          .mg-hist-stat {
            background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
            border: 1px solid #e2e8f0;
            border-top: 3px solid #0f766e;
            border-radius: 13px;
            padding: 0.9rem 1.05rem;
            box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
            transition: transform 0.15s ease, box-shadow 0.16s ease, border-color 0.15s ease;
          }
          .mg-hist-stat:hover {
            transform: translateY(-2px);
            border-color: #99f6e4;
            box-shadow: 0 8px 18px rgba(15, 118, 110, 0.1);
          }
          .mg-trend-card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 11px;
            padding: 0.58rem 0.38rem;
            text-align: center;
            cursor: pointer;
            transition: border-color 0.15s ease, transform 0.14s ease, box-shadow 0.16s ease;
          }
          .mg-trend-card:hover {
            border-color: #0f766e;
            transform: translateY(-2px);
            box-shadow: 0 6px 14px rgba(15, 118, 110, 0.14);
          }
          .mg-hist-control {
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #1e293b;
            border-radius: 9px;
            transition: border-color 0.16s ease, box-shadow 0.18s ease, background-color 0.16s ease;
          }
          .mg-hist-control:hover {
            border-color: #5eead4;
          }
          .mg-hist-control:focus {
            outline: none !important;
            border-color: #0f766e !important;
            background: #fcfffe;
            box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.16) !important;
          }
          .mg-hist-chip {
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #475569;
            border-radius: 999px;
            padding: 0.27rem 0.68rem;
            font-size: 0.75rem;
            font-weight: 700;
            cursor: pointer;
            transition: transform 0.14s ease, border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
          }
          .mg-hist-chip:hover {
            transform: translateY(-1px);
            border-color: #5eead4;
            color: #0f766e;
            background: #f0fdfa;
          }
          .mg-hist-chip.active {
            border-color: transparent;
            background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
            color: #ffffff;
            box-shadow: 0 3px 9px rgba(15, 118, 110, 0.24);
          }
          .mg-hist-chip.active:hover {
            color: #ffffff;
            filter: brightness(1.05);
          }
          .mg-history-card {
            transition: transform 0.15s ease, box-shadow 0.18s ease, border-color 0.15s ease, background-color 0.15s ease;
          }
          .mg-history-card:hover {
            transform: translateY(-1.5px);
            border-color: #5eead4 !important;
            box-shadow: 0 8px 18px rgba(15, 118, 110, 0.09);
          }
          .mg-history-card.selected {
            background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%) !important;
            border-color: #5eead4 !important;
          }
          .mg-hist-action-btn {
            border-radius: 8px;
            padding: 0.34rem 0.62rem;
            font-size: 0.76rem;
            font-weight: 700;
            cursor: pointer;
            transition: transform 0.14s ease, border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
          }
          .mg-hist-action-btn:hover {
            transform: translateY(-1px);
            border-color: #5eead4 !important;
            background: #f0fdfa !important;
            color: #0f766e !important;
          }
          .mg-hist-del-btn {
            border: 1px solid #fecaca;
            background: #ffffff;
            color: #dc2626;
            border-radius: 8px;
            padding: 0.34rem 0.54rem;
            font-size: 0.77rem;
            font-weight: 700;
            cursor: pointer;
            transition: transform 0.14s ease, background-color 0.15s ease;
          }
          .mg-hist-del-btn:hover {
            transform: translateY(-1px);
            background: #fef2f2;
          }
          .mg-hist-open-btn {
            border: none;
            background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
            color: #ffffff;
            border-radius: 8px;
            padding: 0.37rem 0.78rem;
            font-size: 0.77rem;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 0 3px 10px rgba(15, 118, 110, 0.24);
            transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.15s ease;
          }
          .mg-hist-open-btn:hover {
            transform: translateY(-1px);
            filter: brightness(1.06);
            box-shadow: 0 6px 14px rgba(15, 118, 110, 0.3);
          }
          .mg-hist-more-btn {
            border: 1px solid #99f6e4;
            background: #f0fdfa;
            color: #0f766e;
            border-radius: 10px;
            font-size: 0.8rem;
            font-weight: 700;
            padding: 0.5rem 1.3rem;
            cursor: pointer;
            transition: transform 0.14s ease, background-color 0.15s ease, box-shadow 0.15s ease;
          }
          .mg-hist-more-btn:hover {
            transform: translateY(-1px);
            background: #ccfbf1;
            box-shadow: 0 4px 12px rgba(15, 118, 110, 0.14);
          }
        `}</style>

        <div className="mg-hist-hero">
          <div style={{ position: "relative", zIndex: 1 }}>
            <span
              style={{
                display: "inline-block",
                fontSize: "0.72rem",
                fontWeight: 800,
                color: "#5eead4",
                background: "rgba(94, 234, 212, 0.15)",
                border: "1px solid rgba(94, 234, 212, 0.35)",
                padding: "0.18rem 0.62rem",
                borderRadius: "999px",
                marginBottom: "0.45rem",
              }}
            >
              피부 병변 경과 추적 · 리포트 보관함
            </span>
            <h2 style={{ margin: "0 0 0.28rem 0", fontSize: "1.22rem", color: "#ffffff", letterSpacing: "-0.01em" }}>
              🗂️ 내 피부 스크리닝 · 복약 가이드 히스토리
            </h2>
            <p style={{ margin: 0, fontSize: "0.83rem", color: "rgba(226, 232, 240, 0.9)" }}>
              과거 분석 리포트를 다시 열어보거나, 불필요한 기록을 정리하고 두 건의 경과를 나란히 비교해 보세요.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", position: "relative", zIndex: 1 }}>
            <button
              type="button"
              className="mg-hist-hero-btn primary"
              onClick={onStartNewAnalysis}
            >
              + 새 분석 시작하기
            </button>
            <button
              type="button"
              className="mg-hist-hero-btn"
              onClick={onFetchHistory}
            >
              🔄 새로고침
            </button>
          </div>
        </div>

        <div className="mg-stat-grid">
          <div className="mg-hist-stat" style={{ borderTopColor: "#0f766e" }}>
            <div className="mg-stat-label">완료된 분석 리포트</div>
            <div className="mg-stat-value" style={{ color: "#0f766e" }}>
              {completedHistoryList.length}건
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginLeft: "0.35rem" }}>
                (전체 {historyList.length}건)
              </span>
            </div>
          </div>
          <div className="mg-hist-stat" style={{ borderTopColor: "#0284c7" }}>
            <div className="mg-stat-label">가장 자주 확인한 부위</div>
            <div className="mg-stat-value" style={{ color: "#0284c7" }}>{mostFrequentBodyPart}</div>
          </div>
          <div className="mg-hist-stat" style={{ borderTopColor: compareIds.length === 2 ? "#0f766e" : "#64748b" }}>
            <div className="mg-stat-label">2건 경과 비교 선택</div>
            <div className="mg-stat-value" style={{ color: compareIds.length === 2 ? "#0f766e" : "#0f172a" }}>
              {compareIds.length} / 2건 선택됨
            </div>
          </div>
        </div>

        {recentTrendItems.length >= 2 && (
          <div
            style={{
              background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
              border: "1px solid #ccfbf1",
              borderRadius: "13px",
              padding: "0.95rem 1.1rem",
              marginBottom: "1rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.7rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                <span
                  style={{
                    width: "4px",
                    height: "15px",
                    borderRadius: "999px",
                    background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                    display: "inline-block",
                  }}
                />
                <strong style={{ fontSize: "0.88rem", color: "#0f172a" }}>
                  📈 최근 자각 증상 지수 추이 (가려움 · 통증)
                </strong>
                <span style={{ fontSize: "0.73rem", color: "#64748b" }}>
                  카드를 클릭하면 해당 리포트를 바로 엽니다
                </span>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.75rem", fontWeight: 700 }}>
                <span style={{ color: "#0f766e" }}>■ 가려움 (0~10)</span>
                <span style={{ color: "#e11d48" }}>■ 통증 (0~10)</span>
              </div>
            </div>
            <div style={{ overflowX: "auto", paddingBottom: "0.2rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${recentTrendItems.length}, minmax(72px, 1fr))`, gap: "0.45rem", alignItems: "end" }}>
                {recentTrendItems.map((item) => {
                  const itch = Number(item.itch_score || 0);
                  const pain = Number(item.pain_score || 0);
                  const shortDate = formatKstDateTime(item.created_at, true);
                  const bodyLabel = BODY_PART_LABELS[item.body_part] || item.body_part || "";
                  return (
                    <button
                      type="button"
                      key={item.record_id}
                      className="mg-trend-card"
                      onClick={() => onSelectHistoryItem(item)}
                      title={`${item.primary_disease_name} (${bodyLabel}) 리포트 열기`}
                    >
                      <div
                        style={{
                          fontSize: "0.66rem",
                          fontWeight: 700,
                          color: "#0f766e",
                          background: "#f0fdfa",
                          border: "1px solid #99f6e4",
                          borderRadius: "999px",
                          padding: "0.08rem 0.42rem",
                          marginBottom: "0.35rem",
                          display: "inline-block",
                          maxWidth: "100%",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {bodyLabel}
                      </div>
                      <div style={{ height: "62px", display: "flex", justifyContent: "center", alignItems: "flex-end", gap: "0.3rem", marginBottom: "0.35rem" }}>
                        <div
                          title={`가려움 ${itch}/10`}
                          style={{
                            width: "13px",
                            height: `${Math.max(8, itch * 6)}px`,
                            background: "linear-gradient(180deg, #2dd4bf 0%, #0f766e 100%)",
                            borderRadius: "4px 4px 0 0",
                          }}
                        />
                        <div
                          title={`통증 ${pain}/10`}
                          style={{
                            width: "13px",
                            height: `${Math.max(8, pain * 6)}px`,
                            background: "linear-gradient(180deg, #fb7185 0%, #e11d48 100%)",
                            borderRadius: "4px 4px 0 0",
                          }}
                        />
                      </div>
                      <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#1e293b" }}>
                        {itch} / {pain}
                      </div>
                      <div style={{ fontSize: "0.64rem", color: "#64748b", marginTop: "0.1rem" }}>
                        {shortDate}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {comparedPair && (() => {
          const itchDiff = Number(comparedPair.after.itch_score || 0) - Number(comparedPair.before.itch_score || 0);
          const painDiff = Number(comparedPair.after.pain_score || 0) - Number(comparedPair.before.pain_score || 0);
          const formatDiff = (diff) => {
            if (diff < 0) return { text: `▼ ${Math.abs(diff)}점 완화`, color: "#0f766e", bg: "#ccfbf1", border: "#5eead4" };
            if (diff > 0) return { text: `▲ ${diff}점 증가`, color: "#b91c1c", bg: "#fee2e2", border: "#fecaca" };
            return { text: "변화 없음", color: "#475569", bg: "#f1f5f9", border: "#cbd5e1" };
          };
          const itchBadge = formatDiff(itchDiff);
          const painBadge = formatDiff(painDiff);

          return (
            <div
              style={{
                background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                border: "1.5px solid #5eead4",
                borderRadius: "14px",
                padding: "1rem 1.15rem",
                marginBottom: "1rem",
                boxShadow: "0 6px 18px rgba(15, 118, 110, 0.08)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <strong style={{ fontSize: "0.94rem", color: "#0f766e" }}>
                  📊 선택 기록 경과 비교 (이전 기록 → 최근 기록)
                </strong>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.58rem", borderRadius: "999px", background: itchBadge.bg, color: itchBadge.color, border: `1px solid ${itchBadge.border}` }}>
                    가려움: {itchBadge.text}
                  </span>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.58rem", borderRadius: "999px", background: painBadge.bg, color: painBadge.color, border: `1px solid ${painBadge.border}` }}>
                    통증: {painBadge.text}
                  </span>
                  <button
                    type="button"
                    className="mg-hist-action-btn"
                    style={{ border: "1px solid #cbd5e1", background: "#ffffff", color: "#475569", padding: "0.24rem 0.58rem" }}
                    onClick={onClearCompare}
                  >
                    선택 해제
                  </button>
                </div>
              </div>

              <div className="mg-compare-grid">
                {[
                  { label: "이전 기록 (Before)", item: comparedPair.before },
                  { label: "최근 기록 (After)", item: comparedPair.after },
                ].map(({ label, item }) => (
                  <div
                    key={item.record_id}
                    className="mg-compare-box"
                    style={{ border: "1px solid #ccfbf1", borderRadius: "11px" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.38rem" }}>
                      <span
                        style={{
                          fontSize: "0.71rem",
                          fontWeight: 800,
                          color: "#0f766e",
                          background: "#f0fdfa",
                          border: "1px solid #99f6e4",
                          padding: "0.1rem 0.48rem",
                          borderRadius: "999px",
                        }}
                      >
                        {label}
                      </span>
                      <span style={{ fontSize: "0.74rem", color: "#64748b" }}>{formatKstDateTime(item.created_at)}</span>
                    </div>
                    <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.25rem" }}>
                      {item.primary_disease_name} ({BODY_PART_LABELS[item.body_part] || item.body_part})
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#475569", marginBottom: "0.35rem" }}>
                      증상: {(item.symptoms || []).join(", ") || "기록 없음"}
                    </div>
                    <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#334155" }}>
                      가려움 {item.itch_score}/10 · 통증 {item.pain_score}/10
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.65rem",
            padding: "0.78rem 0.92rem",
            background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
            border: "1px solid #ccfbf1",
            borderRadius: "11px",
            marginBottom: "0.95rem",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
            <button
              type="button"
              className={`mg-hist-chip ${historyBodyFilter === "ALL" ? "active" : ""}`}
              onClick={() => {
                setHistoryBodyFilter("ALL");
                setHistoryVisibleCount(6);
              }}
            >
              전체 부위
            </button>
            {availableBodyParts.map((bp) => (
              <button
                key={bp}
                type="button"
                className={`mg-hist-chip ${historyBodyFilter === bp ? "active" : ""}`}
                onClick={() => {
                  setHistoryBodyFilter(bp);
                  setHistoryVisibleCount(6);
                }}
              >
                {BODY_PART_LABELS[bp] || bp}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.55rem" }}>
            <select
              className="mg-hist-control"
              value={historySortBy}
              onChange={(e) => {
                setHistorySortBy(e.target.value);
                setHistoryVisibleCount(6);
              }}
              style={{
                padding: "0.34rem 0.58rem",
                fontSize: "0.78rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <option value="newest">🕒 최신 기록순</option>
              <option value="severity">🔥 증상 강도 높은순</option>
            </select>

            <input
              type="text"
              className="form-control mg-hist-control"
              placeholder="질환명·증상 검색..."
              value={historySearch}
              onChange={(e) => {
                setHistorySearch(e.target.value);
                setHistoryVisibleCount(6);
              }}
              style={{ flex: "1 1 150px", minWidth: 0, maxWidth: "200px", padding: "0.34rem 0.68rem", fontSize: "0.8rem" }}
            />

            {hasActiveFilter && (
              <button
                type="button"
                className="mg-hist-action-btn"
                onClick={() => {
                  setHistoryBodyFilter("ALL");
                  setHistorySearch("");
                  setHistorySortBy("newest");
                  setHistoryVisibleCount(6);
                }}
                style={{
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  padding: "0.34rem 0.58rem",
                }}
              >
                ↺ 초기화
              </button>
            )}

            <label style={{ display: "flex", alignItems: "center", gap: "0.38rem", fontSize: "0.79rem", fontWeight: 700, color: "#334155", cursor: "pointer", whiteSpace: "nowrap" }}>
              <input
                type="checkbox"
                checked={historyOnlyCompleted}
                onChange={(e) => {
                  setHistoryOnlyCompleted(e.target.checked);
                  setHistoryVisibleCount(6);
                }}
              />
              완료된 리포트만 보기
            </label>
          </div>
        </div>

        {loadingHistory ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            <div className="mg-skeleton" style={{ height: "74px" }} />
            <div className="mg-skeleton" style={{ height: "74px" }} />
            <div className="mg-skeleton" style={{ height: "74px" }} />
          </div>
        ) : filteredHistoryList.length === 0 ? (
          <div
            style={{
              padding: "2.2rem 1rem",
              textAlign: "center",
              color: "#64748b",
              background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
              borderRadius: "12px",
              border: "1px dashed #99f6e4",
            }}
          >
            <div style={{ marginBottom: "0.75rem", fontSize: "0.84rem" }}>
              {historyList.length === 0
                ? "아직 저장된 피부 스크리닝 진단 기록이 없습니다. 첫 분석을 실행해 기록을 쌓아 보세요."
                : "조건에 맞는 진단 기록이 없습니다. 필터를 해제하거나 새 AI 스크리닝을 실행해 주세요."}
            </div>
            {hasActiveFilter ? (
              <button
                type="button"
                className="mg-hist-more-btn"
                onClick={() => {
                  setHistoryBodyFilter("ALL");
                  setHistorySearch("");
                  setHistorySortBy("newest");
                  setHistoryVisibleCount(6);
                }}
              >
                ↺ 필터 초기화
              </button>
            ) : (
              <button
                type="button"
                className="mg-hist-open-btn"
                onClick={onStartNewAnalysis}
              >
                + 새 AI 스크리닝 시작하기
              </button>
            )}
          </div>
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.62rem" }}>
              {visibleHistoryList.map((item) => {
                const completed = isCompletedHistoryItem(item);
                const isCompared = compareIds.includes(item.record_id);
                const isSevereScore = Number(item.itch_score || 0) >= 7 || Number(item.pain_score || 0) >= 7;
                const isUrgentTriage = item.triage_level === "EMERGENCY_ER" || item.triage_level === "HIGH_URGENT";
                const leftAccent = !completed
                  ? "#94a3b8"
                  : isUrgentTriage || isSevereScore
                  ? "#dc2626"
                  : "#0f766e";

                return (
                  <div
                    key={item.record_id}
                    className={`mg-history-card${isCompared ? " selected" : ""}`}
                    style={{ borderLeft: `4px solid ${leftAccent}` }}
                  >
                    <div style={{ flex: "1 1 360px", minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.45rem" }}>
                        <strong style={{ fontSize: "0.98rem", color: completed ? "#0f172a" : "#64748b" }}>
                          {completed ? item.primary_disease_name : "⏳ 분석 미완료 기록"}
                        </strong>
                        <span className="badge-pill badge-info">
                          {BODY_PART_LABELS[item.body_part] || item.body_part}
                        </span>
                        {item.triage_level && (
                          <span className={`badge-pill ${isUrgentTriage ? "badge-danger" : "badge-warn"}`}>
                            {TRIAGE_LABELS[item.triage_level] || item.triage_level}
                          </span>
                        )}
                        {isSevereScore && (
                          <span className="badge-pill badge-danger">고강도 증상</span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.81rem", color: "#475569", marginTop: "0.3rem" }}>
                        증상: {(item.symptoms || []).join(", ") || "기록 없음"} ·{" "}
                        <strong style={{ color: "#0f766e" }}>가려움 {item.itch_score}/10</strong> ·{" "}
                        <strong style={{ color: "#e11d48" }}>통증 {item.pain_score}/10</strong>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.42rem", justifyContent: "flex-end" }}>
                      <span style={{ fontSize: "0.75rem", color: "#64748b", marginRight: "0.25rem", whiteSpace: "nowrap" }}>
                        {formatKstDateTime(item.created_at)}
                      </span>

                      {completed && (
                        <button
                          type="button"
                          className="mg-hist-action-btn"
                          onClick={() => onToggleCompare(item.record_id)}
                          style={{
                            border: isCompared ? "1.5px solid #0f766e" : "1px solid #cbd5e1",
                            background: isCompared ? "#f0fdfa" : "#ffffff",
                            color: isCompared ? "#0f766e" : "#475569",
                          }}
                        >
                          {isCompared ? "✓ 비교 선택됨" : "+ 경과 비교"}
                        </button>
                      )}

                      <button
                        type="button"
                        className="mg-hist-action-btn"
                        onClick={() => onReanalyzeFromHistory(item)}
                        style={{
                          border: "1px solid #e2e8f0",
                          background: "#f8fafc",
                          color: "#334155",
                        }}
                      >
                        🔄 이 증상으로 재분석
                      </button>

                      {completed ? (
                        <button
                          type="button"
                          className="mg-hist-open-btn"
                          onClick={() => onSelectHistoryItem(item)}
                        >
                          리포트 열기 →
                        </button>
                      ) : (
                        <span style={{ fontSize: "0.75rem", color: "#94a3b8", padding: "0.34rem 0.5rem" }}>
                          열람 불가
                        </span>
                      )}

                      <button
                        type="button"
                        title="진단 기록 삭제"
                        className="mg-hist-del-btn"
                        onClick={() => onDeleteHistoryItem(item.record_id, item.primary_disease_name)}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredHistoryList.length > historyVisibleCount && (
              <div style={{ marginTop: "0.95rem", textAlign: "center" }}>
                <button
                  type="button"
                  className="mg-hist-more-btn"
                  onClick={() => setHistoryVisibleCount((prev) => prev + 6)}
                >
                  기록 더보기 ({visibleHistoryList.length} / {filteredHistoryList.length}건) ▼
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
