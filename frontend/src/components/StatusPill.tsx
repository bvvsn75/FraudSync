interface StatusPillProps {
  status: string;
}

export function StatusPill({ status }: StatusPillProps) {
  const normalized = status.toUpperCase();
  const style = normalized.includes("HELD")
    ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
    : normalized.includes("RELEASED") || normalized.includes("ALLOWED")
      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
      : normalized.includes("REVIEW")
        ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
        : "border-slate-600 bg-slate-800 text-slate-200";

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${style}`}>
      {status}
    </span>
  );
}
