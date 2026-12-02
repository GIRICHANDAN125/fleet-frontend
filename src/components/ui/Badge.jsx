const VARIANT_CLASSES = {
  Available: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  "On Trip": "bg-blue-50 text-blue-800 ring-blue-700/20",
  "In Progress": "bg-blue-50 text-blue-800 ring-blue-700/20",
  Scheduled: "bg-slate-100 text-slate-700 ring-slate-500/20",
  Completed: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  Maintenance: "bg-amber-50 text-amber-800 ring-amber-600/20",
  Upcoming: "bg-amber-50 text-amber-800 ring-amber-600/20",
  Overdue: "bg-rose-50 text-rose-800 ring-rose-600/20",
  Cancelled: "bg-rose-50 text-rose-800 ring-rose-600/20",
  "Off Duty": "bg-slate-100 text-slate-600 ring-slate-500/20",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Simulated: "bg-slate-100 text-slate-700 ring-slate-400/30",
  neutral: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

const DOT_CLASSES = {
  Available: "bg-emerald-600",
  "On Trip": "bg-blue-700",
  "In Progress": "bg-blue-700",
  Scheduled: "bg-slate-500",
  Completed: "bg-emerald-600",
  Maintenance: "bg-amber-600",
  Upcoming: "bg-amber-600",
  Overdue: "bg-rose-600",
  Cancelled: "bg-rose-600",
  "Off Duty": "bg-slate-400",
  Inactive: "bg-slate-400",
  Simulated: "bg-blue-700",
  neutral: "bg-slate-400",
};

export default function Badge({ status, label, showDot = true, className = "" }) {
  const key = VARIANT_CLASSES[status] ? status : "neutral";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${VARIANT_CLASSES[key]} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[key]}`} />}
      {label || status}
    </span>
  );
}
