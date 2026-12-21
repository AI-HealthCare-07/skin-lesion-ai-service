import { useEffect, useRef, useState } from "react";

const RAW_API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const API_BASE =
  RAW_API_BASE && !RAW_API_BASE.includes("localhost") && !RAW_API_BASE.includes("127.0.0.1")
    ? RAW_API_BASE
    : `https://${window.location.hostname}:8000`;

const REPORT_QUICK_QUESTIONS = [
  "이 연고 바르고 선크림·보습제 발라도 되나요?",
  "스테로이드 연고 중단 시점은 언제가 좋나요?",
  "너무 가려울 때 냉찜질 해도 괜찮을까요?",
];

const ACUTE_TRAUMA_QUICK_QUESTIONS = [
  "화상·물집 부위 초기 냉각과 응급 처치는 어떻게 하나요?",
  "집에 있는 스테로이드·항생제 연고를 발라도 되나요?",
  "병원 진료 시 어떤 증상과 약물 정보를 보여줘야 하나요?",
];

const OOD_UNCERTAIN_QUICK_QUESTIONS = [
  "AI 예측 신뢰도가 낮을 때는 어떤 조치를 취해야 하나요?",
  "진료 전까지 환부를 어떻게 보호하고 관리하는 게 좋을까요?",
  "기존에 바르던 연고가 있는데 계속 사용해도 될까요?",
];

const GENERAL_QUICK_QUESTIONS = [
  "보습제랑 연고는 어떤 순서로 발라야 하나요?",
  "연고 정량 기준인 '1 FTU'가 어느 정도 양인가요?",
  "얼굴에 강한 스테로이드 연고를 바르면 왜 위험한가요?",
];

export default function ReportChatBox({ report, bodyPart, externalQuestion }) {
  const diseaseName = report?.screening?.primary_disease_name || "";
  const medList = (report?.guide?.medication_guide || [])
    .map((m) => String(m.drug_name || "").replace(/^\[[^\]]+\]\s*/, "").trim())
    .filter(Boolean);
  const durWarnings = (report?.guide?.dur_warnings || [])
    .map((w) => w.warning_message || w.message)
    .filter(Boolean);

  const isAcuteTrauma = /화상|외상|수포성/.test(diseaseName);
  const isUncertainOod = /범위 외|비전형/.test(diseaseName);

  const buildInitialMessage = (targetDisease) => {
    if (!targetDisease) {
      return {
        role: "assistant",
        text: "안녕하세요! MediGuide AI 복약 · 피부 상담 도우미입니다. 증상 분석 전이라도 연고 사용법, 보습 순서, 피부 관리에 대해 자유롭게 질문해 주세요.",
        contextTag: "",
        isGreeting: true,
        isUrgentNotice: false,
      };
    }
    if (/화상|외상|수포성/.test(targetDisease)) {
      return {
        role: "assistant",
        text: `🚨 '${targetDisease}' 소견이 연동되었습니다. 급성 화상·수포·외상 부위에는 스테로이드 연고 자가 도포를 중단하시고, 초기 냉각·멸균 보호 및 진료 준비에 대해 질문해 주세요.`,
        contextTag: `${targetDisease} 안전 연동됨`,
        isGreeting: true,
        isUrgentNotice: true,
      };
    }
    return {
      role: "assistant",
      text: `안녕하세요! 방금 분석된 '${targetDisease}' 리포트와 DUR 안전 정보를 바탕으로 궁금한 점을 답변해 드릴게요.`,
      contextTag: `${targetDisease} 문맥 연동됨`,
      isGreeting: true,
      isUrgentNotice: false,
    };
  };

  const [messages, setMessages] = useState([buildInitialMessage(diseaseName)]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuickChips, setShowQuickChips] = useState(true);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const messagesEndRef = useRef(null);
  const lastExternalIdRef = useRef(null);
  const prevDiseaseNameRef = useRef(diseaseName);

  useEffect(() => {
    if (!externalQuestion?.text || externalQuestion.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalQuestion.id;
    sendQuestion(externalQuestion.text);
  }, [externalQuestion]);

  useEffect(() => {
    if (prevDiseaseNameRef.current === diseaseName) return;
    prevDiseaseNameRef.current = diseaseName;

    if (diseaseName) {
      const urgentLink = /화상|외상|수포성/.test(diseaseName);
      const linkText = urgentLink
        ? `🚨 '${diseaseName}' 리포트가 연동되었습니다. 스테로이드 자가 연고 사용을 피하시고, 초기 응급 처치나 보유 약물 주의사항을 물어보세요.`
        : `📋 '${diseaseName}' 분석 리포트가 연동되었습니다! 이제 진단 결과와 보유 약물 DUR 기준으로 맞춤 답변해 드릴게요.`;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: linkText,
          contextTag: `${diseaseName}${medList.length > 0 ? ` · 약물 ${medList.length}종` : ""}`,
          isGreeting: true,
          isUrgentNotice: urgentLink,
        },
      ]);
      setShowQuickChips(true);
    }
  }, [diseaseName]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleClearChat = () => {
    setMessages([buildInitialMessage(diseaseName)]);
    setInput("");
    setShowQuickChips(true);
    setCopiedIdx(null);
  };

  const handleCopyText = async (text, idx) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopiedIdx(idx);
        window.setTimeout(() => setCopiedIdx(null), 1800);
      }
    } catch (e) {
      console.error("복사 실패:", e);
    }
  };

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    setShowQuickChips(false);

    try {
      const res = await fetch(`${API_BASE}/api/v1/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          primary_disease_name: diseaseName,
          body_part: diseaseName ? bodyPart || "" : "",
          medications: diseaseName ? medList : [],
          dur_warnings: diseaseName ? durWarnings : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || `서버 응답 오류 (${res.status})`);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer || "답변을 생성하지 못했습니다.",
          contextTag: data.referenced_context || "",
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "서버 통신 오류가 발생했습니다: " + err.message,
          isUrgentNotice: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const baseReportQuestions = isAcuteTrauma
    ? ACUTE_TRAUMA_QUICK_QUESTIONS
    : isUncertainOod
    ? OOD_UNCERTAIN_QUICK_QUESTIONS
    : REPORT_QUICK_QUESTIONS;

  const quickQuestions = diseaseName
    ? [
        ...(durWarnings.length > 0
          ? ["감지된 DUR 안전 경고 약물, 어떻게 대처해야 하나요?"]
          : []),
        ...baseReportQuestions,
      ]
    : GENERAL_QUICK_QUESTIONS;

  return (
    <div className="no-print mg-chat-shell">
      <style>{`
        @keyframes mgDotPulse {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.85); }
          40% { opacity: 1; transform: scale(1.1); }
        }
        .mg-chat-shell {
          width: 100%;
          box-sizing: border-box;
          background: var(--mg-surface, #ffffff);
          border: 1px solid rgba(204, 251, 241, 0.95);
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
          word-break: keep-all;
        }
        .mg-typing-dot {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #0f766e;
          margin: 0 2px;
          animation: mgDotPulse 1.2s infinite ease-in-out;
        }
        .mg-typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .mg-typing-dot:nth-child(3) { animation-delay: 0.4s; }
        .mg-chat-reset-btn {
          flex-shrink: 0;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.28);
          color: #ffffff;
          border-radius: 8px;
          padding: 0.28rem 0.58rem;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          backdrop-filter: blur(6px);
          transition: background-color 0.15s ease, transform 0.14s ease;
        }
        .mg-chat-reset-btn:hover {
          background: rgba(255, 255, 255, 0.24);
          transform: translateY(-1px);
        }
        .mg-chat-chips-toggle {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #ccfbf1;
          border-radius: 10px;
          padding: 0.4rem 0.68rem;
          font-size: 0.73rem;
          font-weight: 700;
          color: #1e293b;
          cursor: pointer;
          transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.13s ease;
        }
        .mg-chat-chips-toggle:hover {
          border-color: #5eead4;
          transform: translateY(-1px);
        }
        .mg-chat-chip {
          border: 1px solid #99f6e4;
          background: #f0fdfa;
          color: #0f766e;
          border-radius: 999px;
          padding: 0.3rem 0.68rem;
          font-size: 0.73rem;
          font-weight: 700;
          cursor: pointer;
          text-align: left;
          line-height: 1.35;
          transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.12s ease, box-shadow 0.14s ease;
        }
        .mg-chat-chip:hover:not(:disabled) {
          background: #ccfbf1;
          border-color: #0f766e;
          transform: translateY(-1px);
          box-shadow: 0 3px 8px rgba(15, 118, 110, 0.12);
        }
        .mg-chat-chip.dur {
          border-color: #fecaca;
          background: #fef2f2;
          color: #b91c1c;
        }
        .mg-chat-chip.dur:hover:not(:disabled) {
          background: #fee2e2;
          border-color: #ef4444;
          box-shadow: 0 3px 8px rgba(220, 38, 38, 0.12);
        }
        .mg-chat-chip:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }
        .mg-chat-copy-btn {
          border-radius: 999px;
          padding: 0.12rem 0.54rem;
          font-size: 0.68rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.13s ease, border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease;
        }
        .mg-chat-copy-btn:hover {
          transform: translateY(-1px);
          border-color: #5eead4 !important;
          background: #f0fdfa !important;
          color: #0f766e !important;
        }
        .mg-chat-input {
          flex: 1;
          min-width: 0;
          font-size: 0.82rem;
          padding: 0.54rem 0.78rem;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          background: #ffffff;
          color: #0f172a;
          transition: border-color 0.16s ease, box-shadow 0.18s ease, background-color 0.16s ease;
        }
        .mg-chat-input:hover {
          border-color: #5eead4;
        }
        .mg-chat-input:focus {
          outline: none !important;
          border-color: #0f766e !important;
          background: #fcfffe;
          box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.16) !important;
        }
        .mg-chat-send-btn {
          flex-shrink: 0;
          border: none;
          border-radius: 10px;
          padding: 0 0.98rem;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.24);
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.15s ease;
        }
        .mg-chat-send-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.06);
          box-shadow: 0 6px 15px rgba(15, 118, 110, 0.3);
        }
        .mg-chat-send-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.98);
        }
        .mg-chat-send-btn:disabled {
          background: #94a3b8;
          box-shadow: none;
          cursor: not-allowed;
        }
        @media (max-width: 768px) {
          .mg-chat-body {
            padding: 0.72rem 0.78rem !important;
          }
        }
      `}</style>

      {/* 챗봇 상단 헤더 */}
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          boxSizing: "border-box",
          background: isAcuteTrauma
            ? "linear-gradient(135deg, #dc2626 0%, #991b1b 100%)"
            : "linear-gradient(135deg, #0b1f3a 0%, #0a3c6b 55%, #0d6b68 100%)",
          color: "#ffffff",
          padding: "0.9rem 1rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.55rem",
        }}
      >
        <div style={{ minWidth: 0, flex: 1, position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 800, fontSize: "0.93rem" }}>
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: isAcuteTrauma ? "#fde047" : "#5eead4",
                boxShadow: isAcuteTrauma
                  ? "0 0 0 3px rgba(253, 224, 71, 0.32)"
                  : "0 0 0 3px rgba(94, 234, 212, 0.28)",
                flexShrink: 0,
              }}
            />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {diseaseName ? "리포트 연동 AI 복약 상담" : "AI 복약 · 피부 생활 상담"}
            </span>
          </div>
          <div style={{ fontSize: "0.73rem", color: "rgba(226, 232, 240, 0.9)", marginTop: "0.22rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {diseaseName
              ? `연동 문맥: ${diseaseName}${medList.length > 0 ? ` · 약물 ${medList.length}종` : ""}`
              : "식약처 DUR · FTU 연고 도포 기준 안내"}
          </div>
        </div>

        <button
          type="button"
          className="mg-chat-reset-btn"
          onClick={handleClearChat}
          title="대화 내역 초기화"
        >
          ↺ 초기화
        </button>
      </div>

      {/* 본문 영역 */}
      <div className="mg-chat-body" style={{ padding: "0.88rem 0.98rem", boxSizing: "border-box" }}>
        {/* 빠른 질문 추천 칩 */}
        <div style={{ marginBottom: "0.68rem" }}>
          <button
            type="button"
            className="mg-chat-chips-toggle"
            onClick={() => setShowQuickChips((prev) => !prev)}
            style={{
              marginBottom: showQuickChips ? "0.48rem" : 0,
            }}
          >
            <span>💡 자주 묻는 추천 질문 ({quickQuestions.length}개)</span>
            <span style={{ color: "#0f766e" }}>{showQuickChips ? "▲ 접기" : "▼ 펼치기"}</span>
          </button>

          {showQuickChips && (
            <div style={{ display: "flex", gap: "0.38rem", flexWrap: "wrap" }}>
              {quickQuestions.map((q, idx) => {
                const isDurChip = q.includes("DUR");
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`mg-chat-chip${isDurChip ? " dur" : ""}`}
                    onClick={() => sendQuestion(q)}
                    disabled={loading}
                  >
                    {isDurChip ? `🚨 ${q}` : `+ ${q}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 대화 내역 창 */}
        <div
          style={{
            boxSizing: "border-box",
            height: showQuickChips ? "min(235px, 38vh)" : "min(305px, 48vh)",
            overflowY: "auto",
            background: "linear-gradient(180deg, #f8fafc 0%, #f0fdfa 100%)",
            border: "1px solid #ccfbf1",
            borderRadius: "12px",
            padding: "0.78rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.62rem",
            marginBottom: "0.75rem",
            transition: "height 0.18s ease",
          }}
        >
          {messages.map((m, idx) => {
            const isUser = m.role === "user";
            const isUrgentBubble = !isUser && m.isUrgentNotice;
            return (
              <div
                key={idx}
                style={{
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: isUser ? "flex-end" : "flex-start",
                }}
              >
                <div
                  style={{
                    background: isUser
                      ? "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)"
                      : isUrgentBubble
                      ? "#fff5f5"
                      : "#ffffff",
                    color: isUser
                      ? "#ffffff"
                      : isUrgentBubble
                      ? "#991b1b"
                      : "var(--mg-text-main, #1e293b)",
                    border: isUser
                      ? "none"
                      : isUrgentBubble
                      ? "1px solid #fecaca"
                      : "1px solid #e2e8f0",
                    borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                    padding: "0.58rem 0.84rem",
                    fontSize: "0.83rem",
                    lineHeight: 1.54,
                    boxShadow: isUser
                      ? "0 4px 12px rgba(15, 118, 110, 0.22)"
                      : "0 2px 8px rgba(15, 23, 42, 0.04)",
                  }}
                >
                  {m.text}
                </div>

                {!isUser && (m.contextTag || !m.isGreeting) && (
                  <div
                    style={{
                      marginTop: "0.28rem",
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.32rem",
                    }}
                  >
                    {m.contextTag && (
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          color: isUrgentBubble ? "#b91c1c" : "#0f766e",
                          background: isUrgentBubble ? "#fee2e2" : "#f0fdfa",
                          border: isUrgentBubble ? "1px solid #fecaca" : "1px solid #99f6e4",
                          borderRadius: "999px",
                          padding: "0.1rem 0.5rem",
                        }}
                      >
                        근거: {m.contextTag}
                      </span>
                    )}
                    {!m.isGreeting && (
                      <button
                        type="button"
                        className="mg-chat-copy-btn"
                        onClick={() => handleCopyText(m.text, idx)}
                        style={{
                          border: copiedIdx === idx ? "1px solid #5eead4" : "1px solid #cbd5e1",
                          background: copiedIdx === idx ? "#ccfbf1" : "#ffffff",
                          color: copiedIdx === idx ? "#115e59" : "#475569",
                        }}
                      >
                        {copiedIdx === idx ? "✓ 복사됨" : "📋 복사"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div
              style={{
                alignSelf: "flex-start",
                background: "#ffffff",
                border: "1px solid #ccfbf1",
                borderRadius: "14px 14px 14px 4px",
                padding: "0.52rem 0.82rem",
                fontSize: "0.78rem",
                color: "#0f766e",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                boxShadow: "0 2px 6px rgba(15, 118, 110, 0.06)",
              }}
            >
              <span>{diseaseName ? "리포트 문맥 분석 중" : "답변 생성 중"}</span>
              <span>
                <span className="mg-typing-dot" />
                <span className="mg-typing-dot" />
                <span className="mg-typing-dot" />
              </span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 질문 입력 폼 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          style={{ display: "flex", gap: "0.42rem", boxSizing: "border-box" }}
        >
          <input
            type="text"
            className="form-control mg-chat-input"
            placeholder="복약 순서, 연고 사용법, 피부 관리 질문..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            className="mg-chat-send-btn"
            disabled={loading || !input.trim()}
          >
            전송
          </button>
        </form>
      </div>
    </div>
  );
}
