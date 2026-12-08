"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function Feedback({ error, message }) {
  return <>{error && <p className="workspace-feedback workspace-feedback--error" role="alert">{error}</p>}{message && <p className="workspace-feedback" role="status" aria-live="polite">{message}</p>}</>;
}

function describeRequestError(error, fallback) {
  if (typeof error === "string" && error.trim()) return error;
  const parts = [
    error?.message,
    error?.details,
    error?.hint,
    error?.code ? `Error code: ${error.code}` : "",
  ].filter((part) => typeof part === "string" && part.trim());
  return parts.length ? [...new Set(parts)].join(" ") : fallback;
}

function EmptyState({ children }) {
  return <div className="card empty-state"><p>{children}</p></div>;
}

function FormActions({ busy, onCancel, label }) {
  return <div className="workspace-form-actions"><button className="btn btn--primary btn--sm" type="submit" disabled={busy}>{busy ? "Saving…" : label}</button><button className="btn btn--ghost btn--sm" type="button" onClick={onCancel} disabled={busy}>Cancel</button></div>;
}

export function PatientManager({ therapistId, initialPatients }) {
  const router = useRouter();
  const [patients, setPatients] = useState(initialPatients);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [copiedId, setCopiedId] = useState("");

  async function copyPatientCode(patient) {
    try {
      await navigator.clipboard.writeText(patient.patient_code);
      setCopiedId(patient.id);
      window.setTimeout(() => setCopiedId(""), 1800);
    } catch {
      setError("Patient code could not be copied. Select and copy it manually.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const ageValue = String(form.get("age") || "").trim();
    const patient = {
      therapist_id: therapistId,
      full_name: String(form.get("full_name") || "").trim(),
      age: ageValue ? Number(ageValue) : null,
      contact: String(form.get("contact") || "").trim(),
      emergency_contact: String(form.get("emergency_contact") || "").trim(),
      caregiver_name: String(form.get("caregiver_name") || "").trim(),
    };

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("patients")
        .insert(patient)
        .select("id, patient_code, full_name, age, contact, status")
        .single();
      if (insertError) throw insertError;
      setPatients((current) => [data, ...current]);
      router.refresh();
      setMessage(`${data.full_name} was added. Patient code: ${data.patient_code}.`);
      formElement.reset();
      setFormOpen(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The patient could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="section-header therapist-section-heading">
        <div><h2 id="patients-heading">My patients</h2><p>Share each patient&apos;s code with them so their account connects to this record and its plans.</p></div>
        <button className="btn btn--primary btn--sm" type="button" onClick={() => { setFormOpen((open) => !open); setError(""); setMessage(""); }} disabled={!therapistId}>＋ Add patient</button>
      </div>
      <Feedback error={error} message={message} />
      {formOpen && <form className="card workspace-form" onSubmit={handleSubmit}>
        <h3>Patient details</h3>
        <div className="workspace-form-grid">
          <div className="form-field"><label htmlFor="patient-name">Full name</label><input id="patient-name" name="full_name" type="text" autoComplete="name" required /></div>
          <div className="form-field"><label htmlFor="patient-age">Age</label><input id="patient-age" name="age" type="number" min="0" max="130" /></div>
          <div className="form-field"><label htmlFor="patient-contact">Contact number</label><input id="patient-contact" name="contact" type="tel" autoComplete="tel" /></div>
          <div className="form-field"><label htmlFor="patient-emergency-contact">Emergency contact</label><input id="patient-emergency-contact" name="emergency_contact" type="text" /></div>
          <div className="form-field"><label htmlFor="patient-caregiver">Caregiver name</label><input id="patient-caregiver" name="caregiver_name" type="text" /></div>
        </div>
        <FormActions busy={busy} label="Save patient" onCancel={() => setFormOpen(false)} />
      </form>}
      {!patients.length ? <EmptyState>You have no patients yet. Add a patient to get started.</EmptyState> :
        <div className="card table-card patient-table-card"><div className="table-wrap"><table className="data-table patient-data-table"><thead><tr><th scope="col">Patient</th><th scope="col">Patient code</th><th scope="col">Age</th><th scope="col">Contact</th><th scope="col">Status</th></tr></thead><tbody>
          {patients.map((patient) => <tr key={patient.id}><td><span className="patient-overview-name"><span className="patient-overview-avatar" aria-hidden="true">{patient.full_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><strong>{patient.full_name}</strong></span></td><td><span className="patient-code-chip"><code>{patient.patient_code}</code><button type="button" aria-label={`Copy patient code for ${patient.full_name}`} onClick={() => copyPatientCode(patient)} title={copiedId === patient.id ? "Copied" : "Copy patient code"}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" /></svg></button></span>{copiedId === patient.id && <span className="patient-code-feedback" role="status">Copied</span>}</td><td>{patient.age ?? "—"}</td><td>{patient.contact || "—"}</td><td><span className={`patient-status-pill patient-status-pill--${patient.status === "active" ? "active" : "inactive"}`}><i aria-hidden="true" />{patient.status === "active" ? "Active" : patient.status}</span></td></tr>)}
        </tbody></table></div></div>}
    </>
  );
}

export function ExerciseManager({ therapistId, initialExercises, initialSharedExercises = [] }) {
  const router = useRouter();
  const [exercises, setExercises] = useState(initialExercises);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [activeLibraryTab, setActiveLibraryTab] = useState("mine");
  const [sharedExercises, setSharedExercises] = useState(initialSharedExercises);
  const [editingExercise, setEditingExercise] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function saveExerciseChanges(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const changes = {
      name: String(form.get("name") || "").trim(),
      description: String(form.get("description") || "").trim(),
      instructions: String(form.get("instructions") || "").trim(),
      target_repetitions: Number(form.get("target_repetitions") || 0),
      target_duration: Number(form.get("target_duration") || 0),
      image_url: String(form.get("image_url") || "").trim(),
      video_url: String(form.get("video_url") || "").trim(),
    };
    setBusy(true);
    setError("");
    try {
      const { data, error: updateError } = await createClient().from("exercises").update(changes)
        .eq("id", selectedExercise.id).eq("therapist_id", therapistId)
        .select("id, name, description, instructions, target_repetitions, target_duration, image_url, video_url, active").single();
      if (updateError) throw updateError;
      setExercises((current) => current.map((exercise) => exercise.id === data.id ? data : exercise));
      setSelectedExercise(data);
      setEditingExercise(false);
      setMessage("Your exercise copy was updated.");
      router.refresh();
    } catch (requestError) {
      setError(describeRequestError(requestError, "Your exercise copy could not be updated."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const exercise = {
      therapist_id: therapistId,
      name: String(form.get("name") || "").trim(),
      description: String(form.get("description") || "").trim(),
      instructions: String(form.get("instructions") || "").trim(),
      target_repetitions: Number(form.get("target_repetitions") || 0),
      target_duration: Number(form.get("target_duration") || 0),
      image_url: String(form.get("image_url") || "").trim(),
      video_url: String(form.get("video_url") || "").trim(),
    };

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("exercises")
        .insert(exercise)
        .select("id, name, description, instructions, target_repetitions, target_duration, image_url, video_url, active")
        .single();
      if (insertError) throw insertError;
      setExercises((current) => [data, ...current]);
      router.refresh();
      setMessage(`${data.name} was added to your exercise library.`);
      formElement.reset();
      setFormOpen(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The exercise could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="section-header therapist-section-heading">
        <div><h2 id="library-heading">Exercise library</h2><p>Manage your exercises or browse exercises shared by healthcare workers.</p></div>
        {activeLibraryTab === "mine" && <button className="btn btn--secondary btn--sm" type="button" onClick={() => { setFormOpen((open) => !open); setError(""); setMessage(""); }} disabled={!therapistId}>＋ Create exercise</button>}
      </div>
      <div className="library-tabs" role="tablist" aria-label="Exercise libraries">
        <button id="my-exercises-tab" type="button" role="tab" aria-selected={activeLibraryTab === "mine"} aria-controls="my-exercises-panel" onClick={() => setActiveLibraryTab("mine")}>My exercises</button>
        <button id="shared-exercises-tab" type="button" role="tab" aria-selected={activeLibraryTab === "shared"} aria-controls="shared-exercises-panel" onClick={() => setActiveLibraryTab("shared")}>Shared library</button>
      </div>
      <Feedback error={error} message={message} />
      {activeLibraryTab === "mine" && <div id="my-exercises-panel" role="tabpanel" aria-labelledby="my-exercises-tab">
      {formOpen && <form className="card workspace-form" onSubmit={handleSubmit}>
        <h3>Exercise details</h3>
        <div className="workspace-form-grid">
          <div className="form-field"><label htmlFor="exercise-name">Exercise name</label><input id="exercise-name" name="name" type="text" required /></div>
          <div className="form-field"><label htmlFor="exercise-description">Description</label><input id="exercise-description" name="description" type="text" /></div>
          <div className="form-field workspace-form-grid__full"><label htmlFor="exercise-instructions">Instructions</label><textarea id="exercise-instructions" name="instructions" rows="3" required /></div>
          <div className="form-field"><label htmlFor="exercise-repetitions">Target repetitions</label><input id="exercise-repetitions" name="target_repetitions" type="number" min="0" defaultValue="0" required /></div>
          <div className="form-field"><label htmlFor="exercise-duration">Target duration (minutes)</label><input id="exercise-duration" name="target_duration" type="number" min="0" defaultValue="0" required /></div>
          <div className="form-field"><label htmlFor="exercise-image-url">Demonstration image URL (optional)</label><input id="exercise-image-url" name="image_url" type="url" /></div>
          <div className="form-field"><label htmlFor="exercise-video-url">Demonstration video URL (optional)</label><input id="exercise-video-url" name="video_url" type="url" /></div>
        </div>
        <FormActions busy={busy} label="Save exercise" onCancel={() => setFormOpen(false)} />
      </form>}
      {!exercises.length ? <EmptyState>Your exercise library is empty. Create an exercise before assigning a plan.</EmptyState> :
        <div className="card-grid exercise-library-grid">{exercises.map((exercise) => (
          <article className="exercise-library-card" key={exercise.id}>
            <div className="exercise-library-card__heading">
              <h3>{exercise.name}{sharedExercises.some((shared) => shared.source_exercise_id === exercise.id && !shared.deleted_at) && <span className="exercise-shared-badge">Published</span>}</h3>
              <button className="btn btn--ghost btn--sm exercise-library-toggle" type="button" onClick={() => { setSelectedExercise(exercise); setEditingExercise(false); setError(""); }}>
                Show more
              </button>
            </div>
          </article>
        ))}</div>}
      {selectedExercise && (
        <div className="exercise-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedExercise(null); }}>
          <section className="exercise-modal" role="dialog" aria-modal="true" aria-labelledby="exercise-modal-title">
            <div className="exercise-modal__header">
              <div><span className="exercise-library-detail__label">Exercise details</span><h3 id="exercise-modal-title">{selectedExercise.name}</h3></div>
              <button className="exercise-modal__close" type="button" aria-label="Close exercise details" onClick={() => { setSelectedExercise(null); setEditingExercise(false); }}>×</button>
            </div>
            {editingExercise ? <form className="workspace-form" onSubmit={saveExerciseChanges}>
              <div className="workspace-form-grid">
                <div className="form-field"><label htmlFor="edit-exercise-name">Exercise name</label><input id="edit-exercise-name" name="name" defaultValue={selectedExercise.name} required /></div>
                <div className="form-field"><label htmlFor="edit-exercise-description">Description</label><input id="edit-exercise-description" name="description" defaultValue={selectedExercise.description || ""} /></div>
                <div className="form-field workspace-form-grid__full"><label htmlFor="edit-exercise-instructions">Instructions</label><textarea id="edit-exercise-instructions" name="instructions" rows="3" defaultValue={selectedExercise.instructions} required /></div>
                <div className="form-field"><label htmlFor="edit-exercise-repetitions">Target repetitions</label><input id="edit-exercise-repetitions" name="target_repetitions" type="number" min="0" defaultValue={selectedExercise.target_repetitions} required /></div>
                <div className="form-field"><label htmlFor="edit-exercise-duration">Target duration (minutes)</label><input id="edit-exercise-duration" name="target_duration" type="number" min="0" defaultValue={selectedExercise.target_duration} required /></div>
                <div className="form-field"><label htmlFor="edit-exercise-image">Demonstration image URL</label><input id="edit-exercise-image" name="image_url" type="url" defaultValue={selectedExercise.image_url || ""} /></div>
                <div className="form-field"><label htmlFor="edit-exercise-video">Demonstration video URL</label><input id="edit-exercise-video" name="video_url" type="url" defaultValue={selectedExercise.video_url || ""} /></div>
              </div>
              <FormActions busy={busy} label="Save my copy" onCancel={() => setEditingExercise(false)} />
              <Feedback error={error} message="" />
            </form> : <div className="exercise-library-card__details">
              <div className="exercise-library-detail"><span className="exercise-library-detail__label">Description</span><p>{selectedExercise.description || "No description provided."}</p></div>
              <div className="exercise-library-detail"><span className="exercise-library-detail__label">Instructions</span><p>{selectedExercise.instructions || "No instructions provided."}</p></div>
              <div className="exercise-library-targets">
                <div><span className="exercise-library-detail__label">Target repetitions</span><strong>{selectedExercise.target_repetitions}</strong></div>
                <div><span className="exercise-library-detail__label">Target duration</span><strong>{selectedExercise.target_duration} min</strong></div>
              </div>
              {selectedExercise.active !== undefined && <span className={`exercise-library-status${selectedExercise.active ? " is-active" : ""}`}>{selectedExercise.active ? "Active" : "Inactive"}</span>}
              {sharedExercises.some((shared) => shared.source_exercise_id === selectedExercise.id && !shared.deleted_at) && <span className="exercise-shared-badge exercise-shared-badge--detail">Published to shared library</span>}
              <button className="btn btn--primary btn--sm" type="button" onClick={() => setEditingExercise(true)}>Customize my copy</button>
            </div>}
          </section>
        </div>
      )}
      </div>}
      {activeLibraryTab === "shared" && <div id="shared-exercises-panel" role="tabpanel" aria-labelledby="shared-exercises-tab"><SharedExerciseLibrary therapistId={therapistId} ownExercises={exercises} onCopied={(exercise) => { setExercises((current) => [exercise, ...current]); router.refresh(); }} onSharedChange={setSharedExercises} /></div>}
    </>
  );
}

function SharedExerciseLibrary({ therapistId, ownExercises, onCopied, onSharedChange }) {
  const [shared, setShared] = useState([]);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadLibrary = useCallback(async () => {
    setError("");
    const { data, error: queryError } = await createClient().from("shared_exercises")
      .select("id, published_by, source_exercise_id, deleted_at, name, description, instructions, target_repetitions, target_duration, image_url, video_url, created_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (queryError) setError(describeRequestError(queryError, "The shared library could not be loaded. Apply the shared library migration."));
    else {
      setShared(data || []);
      onSharedChange((data || []).filter((exercise) => exercise.published_by === therapistId));
    }
  }, [onSharedChange, therapistId]);

  useEffect(() => {
    const timer = window.setTimeout(loadLibrary, 0);
    return () => window.clearTimeout(timer);
  }, [loadLibrary]);

  async function publish(exercise) {
    setBusyId(exercise.id);
    setError("");
    setMessage("");
    const { error: publishError } = await createClient().from("shared_exercises").insert({
      published_by: therapistId,
      source_exercise_id: exercise.id,
      name: exercise.name,
      description: exercise.description || "",
      instructions: exercise.instructions,
      target_repetitions: exercise.target_repetitions || 0,
      target_duration: exercise.target_duration || 0,
      image_url: exercise.image_url || "",
      video_url: exercise.video_url || "",
    });
    if (publishError) setError(describeRequestError(publishError, "This exercise could not be published."));
    else { setMessage(`${exercise.name} is now available in the shared library.`); await loadLibrary(); }
    setBusyId("");
  }

  async function unpublish(exercise) {
    setBusyId(exercise.id);
    setError("");
    setMessage("");
    const { error: unpublishError } = await createClient().from("shared_exercises")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", exercise.id)
      .eq("published_by", therapistId);
    if (unpublishError) setError(describeRequestError(unpublishError, "This exercise could not be unpublished."));
    else { setMessage(`${exercise.name} was unpublished. Its shared record was kept.`); await loadLibrary(); }
    setBusyId("");
  }

  async function copyExercise(exercise) {
    setBusyId(exercise.id);
    setError("");
    setMessage("");
    const { data, error: copyError } = await createClient().from("exercises").insert({
      therapist_id: therapistId,
      name: exercise.name,
      description: exercise.description || "",
      instructions: exercise.instructions,
      target_repetitions: exercise.target_repetitions || 0,
      target_duration: exercise.target_duration || 0,
      image_url: exercise.image_url || "",
      video_url: exercise.video_url || "",
    }).select("id, name, description, instructions, target_repetitions, target_duration, image_url, video_url, active").single();
    if (copyError) setError(describeRequestError(copyError, "This exercise could not be added to your library."));
    else { onCopied(data); setMessage(`${data.name} was copied to your exercise list. Edit your copy as needed.`); }
    setBusyId("");
  }

  return <section className="shared-library section" aria-labelledby="shared-library-heading">
    <div className="section-header"><div><h2 id="shared-library-heading">Shared exercise library</h2><p>Publish an exercise for other healthcare workers or add a separate copy to your own list.</p></div><button className="btn btn--ghost btn--sm" type="button" onClick={loadLibrary}>Refresh library</button></div>
    <Feedback error={error} message={message} />
    {ownExercises.length > 0 && <div className="card shared-publish-list"><h3>Publish one of your exercises</h3><ul>{ownExercises.map((exercise) => {
      const isPublished = shared.some((item) => item.source_exercise_id === exercise.id && item.published_by === therapistId);
      return <li key={exercise.id}><span>{exercise.name}</span>{isPublished ? <span className="exercise-shared-badge">Published</span> : <button type="button" className="btn btn--secondary btn--sm" onClick={() => publish(exercise)} disabled={!therapistId || busyId === exercise.id}>{busyId === exercise.id ? "Publishing…" : "Publish"}</button>}</li>;
    })}</ul></div>}
    {!shared.length ? <EmptyState>No shared exercises are available yet. Refresh to check the library.</EmptyState> : <div className="card-grid exercise-library-grid">{shared.map((exercise) => {
      const isOwnPublication = exercise.published_by === therapistId;
      return <article className="exercise-library-card shared-exercise-card" key={exercise.id}><div className="shared-exercise-card__heading"><h3>{exercise.name}</h3>{isOwnPublication && <span className="exercise-shared-badge">Published</span>}</div><p>{exercise.description || "Shared exercise"}</p><p>{exercise.target_repetitions} repetitions · {exercise.target_duration} minutes</p><p className="form-hint">{exercise.instructions}</p>{isOwnPublication ? <button type="button" className="btn btn--ghost btn--sm" onClick={() => unpublish(exercise)} disabled={busyId === exercise.id}>{busyId === exercise.id ? "Unpublishing…" : "Unpublish"}</button> : <button type="button" className="btn btn--primary btn--sm" onClick={() => copyExercise(exercise)} disabled={!therapistId || busyId === exercise.id}>{busyId === exercise.id ? "Adding…" : "Add a customizable copy"}</button>}</article>;
    })}</div>}
  </section>;
}

export function PlanManager({ therapistId, patients, exercises, initialPlans }) {
  const router = useRouter();
  const [plans, setPlans] = useState(initialPlans);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const canCreatePlan = Boolean(therapistId && patients.length && exercises.length);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const scheduledDays = form.getAll("scheduled_days").map(String);
    if (!scheduledDays.length) {
      setError("Choose at least one scheduled day.");
      setBusy(false);
      return;
    }
    const plan = {
      patient_id: String(form.get("patient_id") || ""),
      exercise_id: String(form.get("exercise_id") || ""),
      created_by: therapistId,
      scheduled_days: scheduledDays,
      scheduled_time: String(form.get("scheduled_time") || ""),
      target_repetitions: Number(form.get("target_repetitions") || 0),
      target_duration: Number(form.get("target_duration") || 0),
      active: true,
    };

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("rehabilitation_plans")
        .insert(plan)
        .select("id, scheduled_days, scheduled_time, target_repetitions, target_duration, active, patient:patients(full_name, patient_code), exercise:exercises(name)")
        .single();
      if (insertError) throw insertError;
      setPlans((current) => [data, ...current]);
      router.refresh();
      setMessage("The rehabilitation plan was assigned.");
      formElement.reset();
      setFormOpen(false);
    } catch (requestError) {
      setError(describeRequestError(requestError, "The plan could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="section-header therapist-section-heading">
        <div><h2 id="plans-heading">Rehabilitation plans</h2><p>Plans for your linked patients.</p></div>
        <button className="btn btn--primary btn--sm" type="button" onClick={() => { setFormOpen((open) => !open); setError(""); setMessage(""); }} disabled={!canCreatePlan} title={canCreatePlan ? undefined : "Add a patient and an exercise first"}>＋ Assign exercise</button>
      </div>
      {!canCreatePlan && <p className="form-hint">Add a patient and at least one exercise before assigning a plan.</p>}
      <Feedback error={error} message={message} />
      {formOpen && <form className="card workspace-form" onSubmit={handleSubmit}>
        <h3>Assign an exercise</h3>
        <div className="workspace-form-grid">
          <div className="form-field"><label htmlFor="plan-patient">Patient</label><select id="plan-patient" name="patient_id" required defaultValue=""><option value="" disabled>Select a patient</option>{patients.map((patient) => <option value={patient.id} key={patient.id}>{patient.full_name} · {patient.patient_code}</option>)}</select></div>
          <div className="form-field"><label htmlFor="plan-exercise">Exercise</label><select id="plan-exercise" name="exercise_id" required defaultValue=""><option value="" disabled>Select an exercise</option>{exercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.name}</option>)}</select></div>
          <fieldset className="workspace-days"><legend>Scheduled days</legend>{DAYS.map((day) => <label className="workspace-day" key={day}><input type="checkbox" name="scheduled_days" value={day} />{day.slice(0, 3)}</label>)}</fieldset>
          <div className="form-field"><label htmlFor="plan-time">Scheduled time</label><input id="plan-time" name="scheduled_time" type="time" required /></div>
          <div className="form-field"><label htmlFor="plan-repetitions">Target repetitions</label><input id="plan-repetitions" name="target_repetitions" type="number" min="0" defaultValue="0" required /></div>
          <div className="form-field"><label htmlFor="plan-duration">Target duration (minutes)</label><input id="plan-duration" name="target_duration" type="number" min="0" defaultValue="0" required /></div>
        </div>
        <FormActions busy={busy} label="Save plan" onCancel={() => setFormOpen(false)} />
      </form>}
      {!plans.length ? <EmptyState>You have no rehabilitation plans yet.</EmptyState> :
        <div className="card-grid workspace-list">{plans.map((plan) => <article className="card" key={plan.id}><p className="workspace-meta">{plan.patient?.full_name || "Patient"} · {plan.patient?.patient_code || ""}</p><h3>{plan.exercise?.name || "Exercise"}</h3><p>{plan.scheduled_days.join(", ")} at {plan.scheduled_time.slice(0, 5)}</p><p>{plan.target_repetitions} repetitions · {plan.target_duration} minutes</p></article>)}</div>}
    </>
  );
}
