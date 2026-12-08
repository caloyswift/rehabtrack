"use client";

import { useMemo, useState } from "react";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function localDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateKey(date);
}

function statusFor(plan, day, records, today) {
  const record = records.find((item) => item.plan_id === plan.id && localDate(item.completed_at) === dateKey(day));
  if (record) return record.status;
  if (dateKey(day) < today) return "missed";
  return "scheduled";
}

export default function RehabilitationCalendar({ plans = [], records = [], patients = [], showPatientFilter = false }) {
  const [month, setMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));
  const [patientId, setPatientId] = useState("all");
  const today = dateKey(new Date());
  const filteredPlans = showPatientFilter && patientId !== "all" ? plans.filter((plan) => plan.patient_id === patientId) : plans;
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      const key = dateKey(day);
      const events = filteredPlans.filter((plan) => {
        const planStart = plan.created_at ? localDate(plan.created_at) : "";
        return (!planStart || key >= planStart) && (plan.scheduled_days || []).includes(DAY_NAMES[day.getDay()]);
      })
        .map((plan) => ({ plan, status: statusFor(plan, day, records, today) }))
        .sort((a, b) => String(a.plan.scheduled_time).localeCompare(String(b.plan.scheduled_time)));
      return { date: day, key, events };
    });
  }, [filteredPlans, month, records, today]);
  const selectedEvents = days.find((day) => day.key === selectedDay)?.events || [];

  function shiftMonth(amount) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  }

  return <div className="card rehabilitation-calendar">
    <div className="calendar-toolbar">
      <div><h3>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h3><p>Scheduled, completed, and missed activities</p></div>
      <div className="calendar-controls">
        {showPatientFilter && <label className="calendar-patient-filter">Patient<select value={patientId} onChange={(event) => setPatientId(event.target.value)}><option value="all">All patients</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.full_name}</option>)}</select></label>}
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">←</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => { const date = new Date(); setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); setSelectedDay(dateKey(date)); }}>Today</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => shiftMonth(1)} aria-label="Next month">→</button>
      </div>
    </div>
    <div className="calendar-grid" aria-label="Rehabilitation calendar">
      {WEEKDAYS.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
      {days.map(({ date, key, events }) => <button type="button" aria-pressed={selectedDay === key} key={key} className={`calendar-day${date.getMonth() !== month.getMonth() ? " is-outside" : ""}${key === today ? " is-today" : ""}${selectedDay === key ? " is-selected" : ""}`} onClick={() => setSelectedDay(key)}>
        <span className="calendar-day-number">{date.getDate()}</span>
        {events.slice(0, 3).map(({ plan, status }) => <span className={`calendar-event calendar-event--${status}`} key={plan.id}>{showPatientFilter && patientId === "all" ? `${plan.patient?.full_name || "Patient"}: ` : ""}{plan.exercise?.name || "Exercise"}</span>)}
        {events.length > 3 && <span className="calendar-more">+{events.length - 3} more</span>}
      </button>)}
    </div>
    <div className="calendar-legend"><span><i className="calendar-dot calendar-dot--scheduled" /> Scheduled</span><span><i className="calendar-dot calendar-dot--completed" /> Completed</span><span><i className="calendar-dot calendar-dot--missed" /> Missed</span></div>
    <div className="calendar-agenda"><h4>{new Date(`${selectedDay}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h4>
      {!selectedEvents.length ? <p className="form-hint">No activities scheduled for this date.</p> : <ul>{selectedEvents.map(({ plan, status }) => <li key={plan.id}><span className={`calendar-dot calendar-dot--${status}`} /><div><strong>{plan.exercise?.name || "Exercise"}{showPatientFilter && ` · ${plan.patient?.full_name || "Patient"}`}</strong><p>{String(plan.scheduled_time || "").slice(0, 5)} · {status}</p></div></li>)}</ul>}
    </div>
  </div>;
}
