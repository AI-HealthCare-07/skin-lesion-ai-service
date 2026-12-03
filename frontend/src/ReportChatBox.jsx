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

const GENERAL_QUICK_QUESTIONS = [
  "보습제랑 연고는 어떤 순서로 발라야 하나요?",
  "연고 정량 기준인 '1 FTU'가 어느 정도 양인가요?",
  "얼굴에 강한 스테로이드 연고를 바르면 왜 위험한가요?",
];

export default function ReportChatBox({ report, bodyPart }) {
  const diseaseName = report?.screening?.primary_disease_name || "";
  const medList = report?.guide?.medication_guide?.map((m) => m.drug_name) || [];
  const durWarnings = (report?.guide?.dur_warnings || [])
    .map((w) => w.warning_message || w.message)
    .filter(Boolean);

  const buildInitialMessage = (targetDisease) => ({
    role: "assistant",
    text: targetDisease
      ? `안녕하세요! 방금 분석된 '${targetDisease}' 리포트와 DUR 안전 정보를 바탕으로 궁금한 점을 답변해 드릴게요.`
      : "안녕하세요! MediGuide AI 복약 · 피부 상담 도우미입니다. 증상 분석 전이라도 연고 사용법, 보습 순서, 피부 관리에 대해 자유롭게 질문해 주세요.",
    contextTag: targetDisease ? `${targetDisease} 문맥 연동됨` : "",
    isGreeting: true,
  });

  const [messages, setMessages] = useState([buildInitialMessage(diseaseName)]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuickChips, setShowQuickChips] = useState(true);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (diseaseName) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `📋 '${diseaseName}' 분석 리포트가 연동되었습니다! 이제 진단 결과와 보유 약물 DUR 기준으로 맞춤 답변해 드릴게요.`,
          contextTag: `${diseaseName}${medList.length > 0 ? ` · 약물 ${medList.length}종` : ""}`,
          isGreeting: true,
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
        { role: "assistant", text: "서버 통신 오류가 발생했습니다: " + err.message },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = diseaseName
    ? [
        ...(durWarnings.length > 0
          ? ["감지된 DUR 안전 경고 약물, 어떻게 대처해야 하나요?"]
          : []),
        ...REPORT_QUICK_QUESTIONS,
      ]
    : GENERAL_QUICK_QUESTIONS;

  return (
    <div
      className="no-print"
      style={{
        width: "100%",
        maxWidth: "360px",
        boxSizing: "border-box",
        background: "var(--mg-surface, #ffffff)",
        border: "1px solid var(--mg-border, #e2e8f0)",
        borderRadius: "var(--mg-radius-lg, 16px)",
        boxShadow: "0 16px 38px rgba(15, 23, 42, 0.16)",
        overflow: "hidden",
        wordBreak: "keep-all",
      }}
    >
      <style>{`
        @keyframes mgDotPulse {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.85); }
          40% { opacity: 1; transform: scale(1.1); }
        }
        .mg-typing-dot {
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #0d6efd;
          margin: 0 2px;
          animation: mgDotPulse 1.2s infinite ease-in-out;
        }
        .mg-typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .mg-typing-dot:nth-child(3) { animation-delay: 0.4s; }
      `}</style>

      {/* 챗봇 상단 헤더 */}
      <div
        style={{
          boxSizing: "border-box",
          background: "linear-gradient(135deg, var(--mg-primary, #0d6efd) 0%, var(--mg-primary-dark, #0a4296) 100%)",
          color: "#ffffff",
          padding: "0.85rem 0.95rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.42rem", fontWeight: 800, fontSize: "0.92rem" }}>
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "#4ade80",
                boxShadow: "0 0 0 3px rgba(74, 222, 128, 0.28)",
                flexShrink: 0,
              }}
            />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {diseaseName ? "리포트 연동 AI 복약 상담" : "AI 복약 · 피부 생활 상담"}
            </span>
          </div>
          <div style={{ fontSize: "0.73rem", color: "rgba(255,255,255,0.86)", marginTop: "0.2rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {diseaseName
              ? `연동 문맥: ${diseaseName}${medList.length > 0 ? ` · 약물 ${medList.length}종` : ""}`
              : "식약처 DUR · FTU 연고 도포 기준 안내"}
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          title="대화 내역 초기화"
          style={{
            flexShrink: 0,
            background: "rgba(255, 255, 255, 0.16)",
            border: "1px solid rgba(255, 255, 255, 0.28)",
            color: "#ffffff",
            borderRadius: "8px",
            padding: "0.26rem 0.52rem",
            fontSize: "0.72rem",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          ↺ 초기화
        </button>
      </div>

      {/* 본문 영역 */}
      <div style={{ padding: "0.85rem 0.95rem", boxSizing: "border-box" }}>
        {/* 빠른 질문 추천 칩 (대화 시작 후 자동 접힘 및 토글 지원) */}
        <div style={{ marginBottom: "0.65rem" }}>
          <button
            type="button"
            onClick={() => setShowQuickChips((prev) => !prev)}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "0.35rem 0.6rem",
              fontSize: "0.73rem",
              fontWeight: 700,
              color: "#475569",
              cursor: "pointer",
              marginBottom: showQuickChips ? "0.45rem" : 0,
            }}
          >
            <span>💡 자주 묻는 추천 질문 ({quickQuestions.length}개)</span>
            <span style={{ color: "#0d6efd" }}>{showQuickChips ? "▲ 접기" : "▼ 펼치기"}</span>
          </button>

          {showQuickChips && (
            <div style={{ display: "flex", gap: "0.38rem", flexWrap: "wrap" }}>
              {quickQuestions.map((q, idx) => {
                const isDurChip = q.includes("DUR");
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    disabled={loading}
                    style={{
                      border: isDurChip ? "1px solid #fecaca" : "1px solid var(--mg-primary-border, #bfdbfe)",
                      background: isDurChip ? "#fef2f2" : "var(--mg-primary-soft, #eff6ff)",
                      color: isDurChip ? "#b91c1c" : "#1d4ed8",
                      borderRadius: "999px",
                      padding: "0.28rem 0.65rem",
                      fontSize: "0.74rem",
                      fontWeight: 600,
                      cursor: loading ? "not-allowed" : "pointer",
                      textAlign: "left",
                      lineHeight: 1.35,
                    }}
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
            height: showQuickChips ? "235px" : "305px",
            overflowY: "auto",
            background: "var(--mg-surface-muted, #f8fafc)",
            border: "1px solid var(--mg-border, #e2e8f0)",
            borderRadius: "var(--mg-radius-md, 12px)",
            padding: "0.75rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.6rem",
            marginBottom: "0.75rem",
            transition: "height 0.18s ease",
          }}
        >
          {messages.map((m, idx) => {
            const isUser = m.role === "user";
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
                      ? "linear-gradient(135deg, #0d6efd 0%, #0b5ed7 100%)"
                      : "#ffffff",
                    color: isUser ? "#ffffff" : "var(--mg-text-main, #1e293b)",
                    border: isUser ? "none" : "1px solid #cbd5e1",
                    borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                    padding: "0.55rem 0.8rem",
                    fontSize: "0.83rem",
                    lineHeight: 1.52,
                    boxShadow: "0 2px 6px rgba(15, 23, 42, 0.04)",
                  }}
                >
                  {m.text}
                </div>

                {!isUser && (m.contextTag || !m.isGreeting) && (
                  <div
                    style={{
                      marginTop: "0.24rem",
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
                          color: "#0369a1",
                          background: "#e0f2fe",
                          border: "1px solid #bae6fd",
                          borderRadius: "999px",
                          padding: "0.1rem 0.48rem",
                        }}
                      >
                        근거: {m.contextTag}
                      </span>
                    )}
                    {!m.isGreeting && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(m.text, idx)}
                        style={{
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          color: copiedIdx === idx ? "#15803d" : "#475569",
                          borderRadius: "999px",
                          padding: "0.1rem 0.48rem",
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          cursor: "pointer",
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
                border: "1px solid #cbd5e1",
                borderRadius: "14px 14px 14px 4px",
                padding: "0.52rem 0.8rem",
                fontSize: "0.78rem",
                color: "#64748b",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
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
          style={{ display: "flex", gap: "0.4rem", boxSizing: "border-box" }}
        >
          <input
            type="text"
            className="form-control"
            placeholder="복약 순서, 연고 사용법, 피부 관리 질문..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ flex: 1, minWidth: 0, fontSize: "0.82rem", padding: "0.5rem 0.7rem" }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            style={{
              flexShrink: 0,
              border: "none",
              borderRadius: "10px",
              padding: "0 0.9rem",
              background: loading || !input.trim() ? "#94a3b8" : "var(--mg-primary, #0d6efd)",
              color: "#ffffff",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: loading || !input.trim() ? "not-allowed" : "pointer",
              whiteSpace: "nowrap",
            }}
          >
            전송
          </button>
        </form>
      </div>
    </div>
  );
}