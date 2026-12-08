"use client";

import { useState } from "react";
import { DashboardNavigationButton } from "@/components/dashboard-shell";

function initials(name) {
  return String(name || "Patient").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function CopyIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" /></svg>;
}

export default function PatientOverviewTable({ patients = [] }) {
  const [copiedId, setCopiedId] = useState("");
  const [error, setError] = useState("");

  async function copyPatientCode(patient) {
    setError("");
    try {
      await navigator.clipboard.writeText(patient.patient_code);
      setCopiedId(patient.id);
      window.setTimeout(() => setCopiedId(""), 1800);
    } catch {
      setError("Patient code could not be copied. Select and copy it manually.");
    }
  }

  return <section className="overview-patients" aria-labelledby="overview-patients-heading">
    <div className="overview-patients__header">
      <div><h2 id="overview-patients-heading">My patients</h2><p>Share each patient&apos;s code to connect their account and rehabilitation plan.</p></div>
      <DashboardNavigationButton to="patients" className="btn btn--coral"><span aria-hidden="true">＋</span> Add patient</DashboardNavigationButton>
    </div>
    {error && <p className="workspace-feedback workspace-feedback--error" role="alert">{error}</p>}
    {!patients.length ? <div className="overview-patients__empty"><p>No patients added yet.</p><DashboardNavigationButton to="patients" className="btn btn--coral">Add your first patient</DashboardNavigationButton></div> : <div className="table-wrap overview-patients__table-wrap"><table className="data-table overview-patients__table"><thead><tr><th scope="col">Patient</th><th scope="col">Patient code</th><th scope="col">Age</th><th scope="col">Contact</th><th scope="col">Status</th></tr></thead><tbody>
      {patients.map((patient) => <tr key={patient.id}>
        <td><span className="patient-overview-name"><span className="patient-overview-avatar" aria-hidden="true">{initials(patient.full_name)}</span><strong>{patient.full_name}</strong></span></td>
        <td><span className="patient-code-chip"><code>{patient.patient_code}</code><button type="button" aria-label={`Copy patient code for ${patient.full_name}`} onClick={() => copyPatientCode(patient)} title={copiedId === patient.id ? "Copied" : "Copy patient code"}><CopyIcon /></button></span>{copiedId === patient.id && <span className="patient-code-feedback" role="status">Copied</span>}</td>
        <td>{patient.age ?? "—"}</td><td>{patient.contact || "—"}</td>
        <td><span className={`patient-status-pill patient-status-pill--${patient.status === "active" ? "active" : "inactive"}`}><i aria-hidden="true" />{patient.status === "active" ? "Active" : patient.status}</span></td>
      </tr>)}
    </tbody></table></div>}
  </section>;
}
