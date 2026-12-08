const ICONS = {
  patients: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 5a3.5 3.5 0 010 7M18 14.5c2 .7 3.5 2.6 3.5 5.5" /></>,
  exercises: <><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" /></>,
  plans: <><rect x="5" y="4" width="14" height="17" rx="3" /><path d="M9 4V2h6v2M8 11h8M8 15h3m2 1 1.5 1.5L18 14" /></>,
  completed: <><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="9" /></>,
  remaining: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  progress: <><path d="M4 19V5M10 19v-8M16 19V8M22 19H2" /></>,
};

export default function DashboardStatCard({ value, label, tone = "blue", icon = "patients" }) {
  return <article className={`workspace-stat workspace-stat--${tone}`}>
    <span className="workspace-stat__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[icon] || ICONS.patients}</svg></span>
    <div className="workspace-stat__copy"><strong>{value}</strong><span>{label}</span></div>
    <span className="workspace-stat__wash" aria-hidden="true" />
  </article>;
}
