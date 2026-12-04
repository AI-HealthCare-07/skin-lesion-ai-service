import React, { useState } from "react";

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
  const [newAlarmNote, setNewAlarmNote] = useState("보습제 15분 후 환부에 2.5 FTU 도포");
  const [newAlarmTime, setNewAlarmTime] = useState("21:00");

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onCreateSchedule({
      drug_name: newAlarmDrug,
      alarm_time: newAlarmTime,
      dosage_note: newAlarmNote,
    });
  };

  return (
    <section className="card m-sec-form">
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
        onClick={onToggleShow}
      >
        <span style={{ fontWeight: 800, fontSize: "0.92rem" }}>
          ⏰ 복약 · 도포 알림 스케줄러 ({activeScheduleCount}건)
        </span>
        <span style={{ fontSize: "0.8rem", color: "#0d6efd", fontWeight: 700 }}>
          {showScheduler ? "▲ 접기" : "▼ 펼치기"}
        </span>
      </div>

      {showScheduler && (
        <div style={{ marginTop: "0.85rem" }}>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "0.5rem" }}>
            <button
              type="button"
              className="btn-outline"
              style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem" }}
              onClick={onTestAlert}
            >
              🔔 알림 테스트
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.85rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "0.45rem" }}>
              <input
                className="form-control"
                type="text"
                placeholder="약품명"
                value={newAlarmDrug}
                onChange={(e) => setNewAlarmDrug(e.target.value)}
                required
              />
              <input
                className="form-control"
                type="time"
                value={newAlarmTime}
                onChange={(e) => setNewAlarmTime(e.target.value)}
                required
              />
            </div>
            <input
              className="form-control"
              type="text"
              placeholder="복약·도포 메모"
              value={newAlarmNote}
              onChange={(e) => setNewAlarmNote(e.target.value)}
            />
            <button type="submit" className="btn-outline" style={{ width: "100%", fontWeight: 700 }}>
              + 새 복약 알림 등록
            </button>
          </form>

          {schedules.length === 0 ? (
            <div className="form-hint">등록된 복약 알림이 없습니다.</div>
          ) : (
            schedules.map((s) => (
              <div
                key={s.schedule_id}
                className="med-item"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem",
                  opacity: s.is_active ? 1 : 0.6,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ color: s.is_active ? "#0d6efd" : "#64748b" }}>{s.alarm_time}</strong> · <strong>{s.drug_name}</strong>
                  <div className="form-hint" style={{ margin: 0 }}>{s.dosage_note}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => onToggleSchedule(s.schedule_id)}
                    style={{
                      border: "none",
                      borderRadius: "8px",
                      padding: "0.34rem 0.62rem",
                      cursor: "pointer",
                      fontWeight: 700,
                      fontSize: "0.76rem",
                      background: s.is_active ? "#dcfce7" : "#fee2e2",
                      color: s.is_active ? "#166534" : "#991b1b",
                    }}
                  >
                    {s.is_active ? "🔔 ON" : "🔕 OFF"}
                  </button>
                  <button
                    type="button"
                    title="알림 삭제"
                    onClick={() => onDeleteSchedule(s.schedule_id)}
                    style={{
                      border: "1px solid #fecaca",
                      borderRadius: "8px",
                      padding: "0.32rem 0.5rem",
                      background: "#fff",
                      color: "#dc2626",
                      cursor: "pointer",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}