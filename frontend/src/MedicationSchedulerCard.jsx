import React, { useState } from "react";

const SCHEDULER_DRUG_OPTIONS = [
  "리도멕스크림0.15%",
  "프로토픽연고0.1%",
  "엘리델크림1%",
  "더모베이트연고0.05%",
  "다이보베트연고",
  "에로콤크림0.1%",
  "데소웬로션0.05%",
  "락티케어로션1%",
  "비판텐연고",
  "에스로반연고",
  "후시딘연고",
  "미보연고",
  "지르텍정10mg",
  "에바스텔정10mg",
  "알레그라정180mg",
];

const SCHEDULER_TIME_OPTIONS = [
  { value: "07:00", label: "07:00 · 기상" },
  { value: "08:00", label: "08:00 · 아침" },
  { value: "09:00", label: "09:00 · 오전" },
  { value: "12:00", label: "12:00 · 점심 전" },
  { value: "13:00", label: "13:00 · 점심 후" },
  { value: "18:00", label: "18:00 · 저녁 전" },
  { value: "19:00", label: "19:00 · 저녁 후" },
  { value: "20:00", label: "20:00 · 세안 후" },
  { value: "21:00", label: "21:00 · 취침 준비" },
  { value: "22:00", label: "22:00 · 취침 전" },
  { value: "23:00", label: "23:00 · 야간" },
];

const SCHEDULER_PRESETS = [
  {
    label: "🌅 아침 보습·도포 (08:00)",
    drug: "리도멕스크림0.15%",
    time: "08:00",
    note: "세안 후 3분 내 보습 → 15분 뒤 얇게 도포",
  },
  {
    label: "🌙 취침 전 도포 (21:00)",
    drug: "프로토픽연고0.1%",
    time: "21:00",
    note: "취침 전 환부에만 얇게 도포 (자외선 주의)",
  },
  {
    label: "💊 항히스타민 복용 (22:00)",
    drug: "지르텍정10mg",
    time: "22:00",
    note: "야간 가려움 완화 · 1일 1회 1정 물과 복용",
  },
];

export default function MedicationSchedulerCard({
  schedules,
  activeScheduleCount,
  showScheduler,
  onToggleShow,
  onCreateSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onTestAlert,
}) {
  const [newAlarmDrug, setNewAlarmDrug] = useState("리도멕스크림0.15%");
  const [isCustomDrug, setIsCustomDrug] = useState(false);
  const [newAlarmNote, setNewAlarmNote] = useState("보습제 15분 후 환부에 2.5 FTU 도포");
  const [newAlarmTime, setNewAlarmTime] = useState("21:00");
  const [justAdded, setJustAdded] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  const handleRequestNotifPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
    } catch (err) {
      console.error("알림 권한 요청 오류:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedDrug = newAlarmDrug.trim();
    if (!trimmedDrug) return;

    await onCreateSchedule({
      drug_name: trimmedDrug,
      alarm_time: newAlarmTime,
      dosage_note: newAlarmNote.trim() || "권장 정량 도포·복용",
    });

    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }

    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <section className="card m-sec-form" style={{ wordBreak: "keep-all" }}>
      <style>{`
        .mg-sched-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
          user-select: none;
        }
        .mg-sched-toggle-pill {
          font-size: 0.74rem;
          font-weight: 700;
          color: #0f766e;
          background: #f0fdfa;
          border: 1px solid #99f6e4;
          border-radius: 999px;
          padding: 0.2rem 0.62rem;
          white-space: nowrap;
          transition: background-color 0.14s ease, border-color 0.14s ease, transform 0.12s ease;
        }
        .mg-sched-header:hover .mg-sched-toggle-pill {
          background: #ccfbf1;
          border-color: #5eead4;
          transform: translateY(-1px);
        }
        .mg-sched-preset-chip {
          border-radius: 999px;
          padding: 0.24rem 0.58rem;
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.13s ease, background-color 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
        }
        .mg-sched-preset-chip:hover {
          transform: translateY(-1px);
          border-color: #0f766e !important;
          box-shadow: 0 3px 8px rgba(15, 118, 110, 0.12);
        }
        .mg-sched-form-box {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #ccfbf1;
          border-radius: 12px;
          padding: 0.78rem;
          margin-bottom: 0.85rem;
        }
        .mg-sched-form-box .form-control {
          font-size: 0.78rem;
          padding: 0.44rem 0.56rem;
          line-height: 1.3;
          height: 36px;
          box-sizing: border-box;
          border: 1px solid #cbd5e1;
          border-radius: 9px;
          background: #ffffff;
          transition: border-color 0.16s ease, box-shadow 0.18s ease;
        }
        .mg-sched-form-box .form-control:hover {
          border-color: #5eead4;
        }
        .mg-sched-form-box .form-control:focus {
          outline: none !important;
          border-color: #0f766e !important;
          box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.16) !important;
        }
        .mg-sched-form-box input.form-control {
          height: auto;
          padding: 0.48rem 0.65rem;
        }
        .mg-sched-mode-btn {
          border: none;
          background: none;
          padding: 0;
          font-size: 0.68rem;
          font-weight: 700;
          color: #0f766e;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .mg-sched-mode-btn:hover {
          color: #115e59;
        }
        .mg-sched-test-btn {
          border: 1px solid #99f6e4;
          background: #ffffff;
          color: #0f766e;
          border-radius: 8px;
          padding: 0.24rem 0.6rem;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.13s ease, background-color 0.14s ease, border-color 0.14s ease;
        }
        .mg-sched-test-btn:hover {
          background: #f0fdfa;
          border-color: #0f766e;
          transform: translateY(-1px);
        }
        .mg-sched-submit-btn {
          width: 100%;
          border: none;
          border-radius: 10px;
          padding: 0.56rem 0.8rem;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.22);
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.16s ease;
        }
        .mg-sched-submit-btn:hover {
          transform: translateY(-1px);
          filter: brightness(1.06);
          box-shadow: 0 7px 16px rgba(15, 118, 110, 0.28);
        }
        .mg-sched-item {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-left: 4px solid #0f766e;
          border-radius: 11px;
          padding: 0.72rem 0.82rem;
          margin-bottom: 0.55rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 0.55rem;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          transition: transform 0.14s ease, box-shadow 0.16s ease, border-color 0.14s ease;
        }
        .mg-sched-item:hover {
          transform: translateY(-1px);
          border-color: #5eead4;
          box-shadow: 0 6px 14px rgba(15, 118, 110, 0.09);
        }
        .mg-sched-item.inactive {
          border-left-color: #cbd5e1;
          background: #f8fafc;
          opacity: 0.74;
        }
        .mg-sched-state-btn {
          border-radius: 8px;
          padding: 0.3rem 0.58rem;
          cursor: pointer;
          font-weight: 700;
          font-size: 0.74rem;
          transition: transform 0.13s ease, filter 0.14s ease;
        }
        .mg-sched-state-btn:hover {
          transform: translateY(-1px);
          filter: brightness(0.98);
        }
        .mg-sched-del-btn {
          border: 1px solid #fecaca;
          border-radius: 8px;
          padding: 0.3rem 0.48rem;
          background: #ffffff;
          color: #dc2626;
          cursor: pointer;
          font-size: 0.76rem;
          font-weight: 700;
          transition: transform 0.13s ease, background-color 0.14s ease;
        }
        .mg-sched-del-btn:hover {
          transform: translateY(-1px);
          background: #fef2f2;
        }
      `}</style>

      <div className="mg-sched-header" onClick={onToggleShow}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.48rem", minWidth: 0 }}>
          <span
            style={{
              width: "4px",
              height: "16px",
              borderRadius: "999px",
              background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
              display: "inline-block",
              flexShrink: 0,
            }}
          />
          <span style={{ fontWeight: 800, fontSize: "0.92rem", color: "#0f172a" }}>
            ⏰ 복약 · 도포 알림 스케줄러
          </span>
          <span
            style={{
              fontSize: "0.7rem",
              fontWeight: 800,
              color: activeScheduleCount > 0 ? "#0f766e" : "#64748b",
              background: activeScheduleCount > 0 ? "#f0fdfa" : "#f1f5f9",
              border: activeScheduleCount > 0 ? "1px solid #99f6e4" : "1px solid #e2e8f0",
              borderRadius: "999px",
              padding: "0.1rem 0.48rem",
            }}
          >
            {activeScheduleCount}건
          </span>
        </div>

        <span className="mg-sched-toggle-pill">
          {showScheduler ? "▲ 접기" : "▼ 펼치기"}
        </span>
      </div>

      {showScheduler && (
        <div style={{ marginTop: "0.85rem", paddingTop: "0.8rem", borderTop: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.55rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.38rem", flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#475569" }}>
                정시 도포·복용 알림
              </span>
              {notifPermission === "granted" ? (
                <span
                  style={{
                    fontSize: "0.66rem",
                    fontWeight: 700,
                    color: "#0f766e",
                    background: "#f0fdfa",
                    border: "1px solid #99f6e4",
                    borderRadius: "999px",
                    padding: "0.08rem 0.45rem",
                  }}
                >
                  ✓ 브라우저 알림 켜짐
                </span>
              ) : notifPermission === "default" ? (
                <button
                  type="button"
                  onClick={handleRequestNotifPermission}
                  style={{
                    fontSize: "0.66rem",
                    fontWeight: 700,
                    color: "#b45309",
                    background: "#fffbeb",
                    border: "1px solid #fde68a",
                    borderRadius: "999px",
                    padding: "0.08rem 0.48rem",
                    cursor: "pointer",
                  }}
                >
                  🔔 알림 권한 허용하기
                </button>
              ) : null}
            </div>

            <button
              type="button"
              className="mg-sched-test-btn"
              onClick={onTestAlert}
            >
              🔔 알림 테스트
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.34rem", marginBottom: "0.58rem" }}>
            {SCHEDULER_PRESETS.map((preset) => {
              const isPresetActive =
                newAlarmDrug === preset.drug && newAlarmTime === preset.time;
              return (
                <button
                  key={preset.label}
                  type="button"
                  className="mg-sched-preset-chip"
                  onClick={() => {
                    setIsCustomDrug(false);
                    setNewAlarmDrug(preset.drug);
                    setNewAlarmTime(preset.time);
                    setNewAlarmNote(preset.note);
                  }}
                  style={{
                    border: isPresetActive ? "1.5px solid #0f766e" : "1px solid #99f6e4",
                    background: isPresetActive ? "#ccfbf1" : "#f0fdfa",
                    color: isPresetActive ? "#115e59" : "#0f766e",
                  }}
                >
                  {isPresetActive ? `✓ ${preset.label}` : preset.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="mg-sched-form-box" style={{ display: "flex", flexDirection: "column", gap: "0.52rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.05fr 1.15fr", gap: "0.42rem" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.22rem" }}>
                  <label style={{ fontSize: "0.7rem", fontWeight: 700, color: "#475569" }}>
                    약품명 {isCustomDrug ? "입력" : "선택"}
                  </label>
                  <button
                    type="button"
                    className="mg-sched-mode-btn"
                    onClick={() => {
                      setIsCustomDrug((prev) => {
                        const next = !prev;
                        if (!next && !SCHEDULER_DRUG_OPTIONS.includes(newAlarmDrug)) {
                          setNewAlarmDrug(SCHEDULER_DRUG_OPTIONS[0]);
                        }
                        return next;
                      });
                    }}
                  >
                    {isCustomDrug ? "📋 목록 선택" : "✏️ 직접 입력"}
                  </button>
                </div>

                {isCustomDrug ? (
                  <input
                    className="form-control"
                    type="text"
                    placeholder="예: 비판텐연고"
                    value={newAlarmDrug}
                    onChange={(e) => setNewAlarmDrug(e.target.value)}
                    required
                  />
                ) : (
                  <select
                    className="form-control"
                    value={newAlarmDrug}
                    onChange={(e) => setNewAlarmDrug(e.target.value)}
                    required
                  >
                    {SCHEDULER_DRUG_OPTIONS.map((drug) => (
                      <option key={drug} value={drug}>
                        {drug}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ minWidth: 0 }}>
                <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "#475569", marginBottom: "0.22rem" }}>
                  알림 시간 선택
                </label>
                <select
                  className="form-control"
                  value={newAlarmTime}
                  onChange={(e) => setNewAlarmTime(e.target.value)}
                  required
                >
                  {SCHEDULER_TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "#475569", marginBottom: "0.22rem" }}>
                복약 · 도포 메모
              </label>
              <input
                className="form-control"
                type="text"
                placeholder="예: 보습제 15분 후 환부에 얇게 도포"
                value={newAlarmNote}
                onChange={(e) => setNewAlarmNote(e.target.value)}
              />
            </div>

            <button type="submit" className="mg-sched-submit-btn">
              {justAdded ? "✓ 새 복약 알림이 등록되었습니다" : "+ 새 복약 알림 등록"}
            </button>
          </form>

          {schedules.length === 0 ? (
            <div
              style={{
                padding: "0.95rem 0.75rem",
                textAlign: "center",
                fontSize: "0.78rem",
                color: "#475569",
                background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                border: "1px dashed #99f6e4",
                borderRadius: "10px",
              }}
            >
              등록된 복약 알림이 없습니다. 위에서 시간과 약품명을 선택해 추가해 보세요.
            </div>
          ) : (
            <div>
              {schedules.map((s) => (
                <div
                  key={s.schedule_id}
                  className={`mg-sched-item${s.is_active ? "" : " inactive"}`}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.38rem", flexWrap: "wrap", marginBottom: "0.18rem" }}>
                      <span
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 800,
                          color: s.is_active ? "#0f766e" : "#64748b",
                          background: s.is_active ? "#f0fdfa" : "#e2e8f0",
                          border: s.is_active ? "1px solid #99f6e4" : "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "0.08rem 0.42rem",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {s.alarm_time}
                      </span>
                      <strong style={{ fontSize: "0.84rem", color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {s.drug_name}
                      </strong>
                    </div>
                    <div className="form-hint" style={{ margin: 0, fontSize: "0.74rem" }}>{s.dosage_note}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="mg-sched-state-btn"
                      onClick={() => onToggleSchedule(s.schedule_id)}
                      style={{
                        border: s.is_active ? "1px solid #5eead4" : "1px solid #fecaca",
                        background: s.is_active ? "#f0fdfa" : "#fef2f2",
                        color: s.is_active ? "#0f766e" : "#b91c1c",
                      }}
                    >
                      {s.is_active ? "🔔 ON" : "🔕 OFF"}
                    </button>
                    <button
                      type="button"
                      title="알림 삭제"
                      className="mg-sched-del-btn"
                      onClick={() => onDeleteSchedule(s.schedule_id)}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
