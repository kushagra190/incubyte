export default function StatusBadge({ status }) {
  const style =
    status === "confirmed"
      ? "bg-success-soft text-success"
      : "bg-secondary text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${style}`}
    >
      {status}
    </span>
  );
}
