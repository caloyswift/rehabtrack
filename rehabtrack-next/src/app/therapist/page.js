import { Suspense } from "react";
import { connection } from "next/server";
import DashboardShell from "@/components/dashboard-shell";
import { requireProfile } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { ExerciseManager, PatientManager, PlanManager } from "@/components/therapist-data-forms";
import RehabilitationCalendar from "@/components/rehabilitation-calendar";
import RehabilitationExport from "@/components/rehabilitation-export";
import DashboardStatCard from "@/components/dashboard-stat-card";
import PatientOverviewTable from "@/components/patient-overview-table";

const navItems = [
  { id: "overview", icon: "⌂", label: "Overview" },
  { id: "patients", icon: "♙", label: "My patients" },
  { id: "calendar", icon: "▦", label: "Calendar" },
  { id: "exercises", icon: "↗", label: "Exercise library" },
  { id: "plans", icon: "▤", label: "Rehabilitation plans" },
  { id: "activity", icon: "▥", label: "Recent activity" },
  { id: "notifications", icon: "◉", label: "Notifications" },
  { id: "export", icon: "⇩", label: "Data export" },
];

async function TherapistDashboardContent() {
  await connection();
  const profile = await requireProfile("therapist");
  const displayName = profile?.full_name || "Healthcare worker";
  let patients = [];
  let exercises = [];
  let publishedExercises = [];
  let plans = [];
  let records = [];
  let conditionLogs = [];
  let notifications = [];
  let loadError = "";

  if (profile) {
    const supabase = await createClient();
    const [patientResult, exerciseResult, planResult, recordResult, conditionResult, notificationResult, publishedResult] = await Promise.all([
      supabase.from("patients").select("id, patient_code, full_name, age, contact, status").order("created_at", { ascending: false }),
      supabase.from("exercises").select("id, name, description, instructions, target_repetitions, target_duration, image_url, video_url, active").eq("therapist_id", profile.id).order("created_at", { ascending: false }),
      supabase.from("rehabilitation_plans").select("id, patient_id, created_at, scheduled_days, scheduled_time, target_repetitions, target_duration, active, patient:patients(full_name, patient_code), exercise:exercises(name)").order("created_at", { ascending: false }),
      supabase.from("exercise_records").select("id, patient_id, plan_id, exercise_id, status, repetitions, duration, difficulty, recorded_as, notes, completed_at").order("completed_at", { ascending: false }).limit(1000),
      supabase.from("condition_logs").select("id, patient_id, feeling, pain_score, notes, recorded_as, created_at").order("created_at", { ascending: false }).limit(1000),
      supabase.from("notifications").select("id, patient_id, type, title, message, read_at, created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("shared_exercises").select("id, published_by, source_exercise_id, deleted_at, name, instructions, target_repetitions, target_duration").eq("published_by", profile.id).is("deleted_at", null),
    ]);
    patients = patientResult.data || [];
    exercises = exerciseResult.data || [];
    publishedExercises = publishedResult.data || [];
    plans = planResult.data || [];
    records = recordResult.data || [];
    conditionLogs = conditionResult.data || [];
    notifications = notificationResult.data || [];
    const failedQuery = [patientResult, exerciseResult, planResult, recordResult, conditionResult, notificationResult, publishedResult].find((result) => result.error);
    if (failedQuery) loadError = failedQuery.error.message;
  }

  return (
    <DashboardShell
      authenticated={Boolean(profile)}
      displayName={displayName}
      eyebrow="HEALTHCARE WORKER SPACE"
      intro="Welcome"
      summary="Manage your patients and rehabilitation plans."
      roleLabel="Healthcare worker"
      navItems={navItems}
      panes={{
        overview: <section id="overview" className="section therapist-overview" aria-labelledby="overview-heading"><div className="section-header"><div><h2 id="overview-heading">Practice overview</h2><p>Your workspace summary.</p></div></div>{loadError && <p className="workspace-feedback workspace-feedback--error" role="alert">Could not load your data: {loadError}</p>}<div className="workspace-stats therapist-stats"><DashboardStatCard value={patients.filter((patient) => patient.status === "active").length} label="Active patients" tone="blue" icon="patients" /><DashboardStatCard value={exercises.filter((exercise) => exercise.active).length} label="Active exercises" tone="teal" icon="exercises" /><DashboardStatCard value={plans.filter((plan) => plan.active).length} label="Active plans" tone="coral" icon="plans" /></div><PatientOverviewTable patients={patients} /></section>,
        patients: <section id="patients" className="section" aria-labelledby="patients-heading"><PatientManager therapistId={profile?.id} initialPatients={patients} /></section>,
        calendar: <section id="calendar" className="section" aria-labelledby="calendar-heading"><div className="section-header"><div><h2 id="calendar-heading">Patient activity calendar</h2><p>Review one patient&apos;s schedule or the full practice overview.</p></div></div><RehabilitationCalendar plans={plans} records={records} patients={patients} showPatientFilter /></section>,
        exercises: <section id="exercises" className="section" aria-labelledby="library-heading"><ExerciseManager therapistId={profile?.id} initialExercises={exercises} initialSharedExercises={publishedExercises} /></section>,
        plans: <section id="plans" className="section" aria-labelledby="plans-heading"><PlanManager therapistId={profile?.id} patients={patients} exercises={exercises} initialPlans={plans} /></section>,
        activity: <section id="activity" className="section" aria-labelledby="activity-heading"><div className="section-header"><div><h2 id="activity-heading">Recent activity</h2><p>Updates from your patients&apos; rehabilitation logs.</p></div></div>{records.length ? <div className="card table-card"><div className="table-wrap"><table className="data-table"><thead><tr><th>Patient</th><th>Exercise</th><th>Status</th><th>Date</th></tr></thead><tbody>{records.slice(0, 30).map((record) => <tr key={record.id}><td>{patients.find((patient) => patient.id === record.patient_id)?.full_name || "Patient"}</td><td>{plans.find((plan) => plan.id === record.plan_id)?.exercise?.name || "Exercise"}</td><td>{record.status}</td><td>{new Date(record.completed_at).toLocaleString()}</td></tr>)}</tbody></table></div></div> : <div className="card empty-state"><p>There is no patient activity to show yet.</p></div>}</section>,
        notifications: <section id="notifications" className="section" aria-labelledby="notifications-heading"><div className="section-header"><div><h2 id="notifications-heading">Notifications</h2><p>Missed activity alerts from patients in your care.</p></div></div>{notifications.length ? <div className="card patient-notifications"><ul className="notification-list">{notifications.map((notification) => <li className={`notification-item ${notification.read_at ? "" : "unread"}`} key={notification.id}><span className="n-icon" aria-hidden="true">!</span><div className="patient-notification-body"><strong>{notification.title}</strong><p>{notification.message}</p><span className="n-time">{new Date(notification.created_at).toLocaleString()}</span></div></li>)}</ul></div> : <div className="card empty-state"><p>No notifications yet. Missed activity alerts will appear here.</p></div>}</section>,
        export: <section id="export" className="section" aria-labelledby="export-heading"><div className="section-header"><div><h2 id="export-heading">Rehabilitation data export</h2><p>Export records for patients in your care.</p></div></div><RehabilitationExport role="therapist" patients={patients} plans={plans} records={records} conditionLogs={conditionLogs} /></section>,
      }}
    />
  );
}

export default function TherapistDashboard() {
  return (
    <Suspense fallback={<div className="container dashboard-container" aria-busy="true"><div className="card empty-state"><p>Loading your healthcare worker dashboard…</p></div></div>}>
      <TherapistDashboardContent />
    </Suspense>
  );
}
