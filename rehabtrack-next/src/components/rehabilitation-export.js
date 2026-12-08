"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function downloadJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function fileDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function RehabilitationExport({ role, patient, patients = [], plans = [], records = [], conditionLogs = [] }) {
  const [patientId, setPatientId] = useState(patient?.id || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedPatient = patient || patients.find((item) => item.id === patientId);
  const summary = useMemo(() => {
    const selectedPlans = role === "therapist" ? plans.filter((plan) => plan.patient_id === patientId) : plans;
    const selectedRecords = role === "therapist" ? records.filter((record) => record.patient_id === patientId) : records;
    const selectedConditions = role === "therapist" ? conditionLogs.filter((log) => log.patient_id === patientId) : conditionLogs;
    const completed = selectedRecords.filter((record) => record.status === "completed").length;
    const missed = selectedRecords.filter((record) => record.status === "missed").length;
    return { selectedPlans, selectedRecords, selectedConditions, completed, missed, rate: selectedRecords.length ? Math.round(completed / selectedRecords.length * 100) : 0 };
  }, [conditionLogs, patientId, plans, records, role]);

  async function fetchAll(supabase, table, patientKey, patientKeyValue, select) {
    const rows = [];
    for (let start = 0; ; start += 1000) {
      const { data, error: queryError } = await supabase.from(table).select(select).eq(patientKey, patientKeyValue).range(start, start + 999);
      if (queryError) throw queryError;
      rows.push(...(data || []));
      if (!data || data.length < 1000) return rows;
    }
  }

  async function exportData() {
    setError("");
    if (!selectedPatient) {
      setError("Choose a patient before exporting.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const [exportPlans, exportRecords, exportConditions] = await Promise.all([
        fetchAll(supabase, "rehabilitation_plans", "patient_id", selectedPatient.id, "*, exercise:exercises(name, description, instructions, image_url, video_url)"),
        fetchAll(supabase, "exercise_records", "patient_id", selectedPatient.id, "*"),
        fetchAll(supabase, "condition_logs", "patient_id", selectedPatient.id, "*"),
      ]);
      const completed = exportRecords.filter((record) => record.status === "completed").length;
      const missed = exportRecords.filter((record) => record.status === "missed").length;
      const report = {
        exported_at: new Date().toISOString(),
        patient: { name: selectedPatient.full_name, patient_code: selectedPatient.patient_code },
        progress_summary: { assigned_plans: exportPlans.length, recorded_activities: exportRecords.length, completed_activities: completed, missed_activities: missed, completion_percentage: exportRecords.length ? Math.round(completed / exportRecords.length * 100) : 0 },
        rehabilitation_plans: exportPlans,
        exercise_activity_records: exportRecords,
        condition_logs: exportConditions,
      };
      const safeName = selectedPatient.full_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "patient";
      downloadJson(`rehabtrack-${safeName}-${fileDate()}.json`, report);
    } catch (requestError) {
      setError(requestError?.message || "The export could not be prepared. Check that the latest Supabase migration has been applied.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="card export-card" aria-labelledby="export-heading">
    <div><h3 id="export-heading">Rehabilitation data export</h3><p>Download plans, exercise records, condition logs, and a progress summary as a JSON file.</p></div>
    {role === "therapist" && <label className="form-field export-patient-select">Patient<select value={patientId} onChange={(event) => setPatientId(event.target.value)}><option value="">Choose a patient</option>{patients.map((item) => <option key={item.id} value={item.id}>{item.full_name} · {item.patient_code}</option>)}</select></label>}
    {error && <p role="alert" className="workspace-feedback workspace-feedback--error">{error}</p>}
    <div className="export-summary"><span>{summary.selectedPlans.length} plans</span><span>{summary.selectedRecords.length} activities</span><span>{summary.selectedConditions.length} condition logs</span><span>{summary.rate}% completion</span></div>
    <button type="button" className="btn btn--primary btn--sm" onClick={exportData} disabled={busy || (role === "therapist" && !patientId)}>{busy ? "Preparing export…" : "Download export"}</button>
  </section>;
}
