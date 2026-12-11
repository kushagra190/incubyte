export default function StatusBadge({ status }) {
  const gradient =
    status === "confirmed"
      ? "from-emerald-600/90 to-teal-600/90"
      : "from-slate-600/90 to-slate-700/90";
  return (
    <span
      className={`inline-flex items-center rounded-full bg-gradient-to-r px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white ${gradient}`}
    >
      {status}
    </span>
  );
}
