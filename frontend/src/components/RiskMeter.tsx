interface RiskMeterProps {
  score: number;
}

export function RiskMeter({ score }: RiskMeterProps) {
  const clamped = Math.max(0, Math.min(score, 100));
  const color =
    clamped >= 85
      ? "from-rose-400 to-red-500"
      : clamped >= 70
        ? "from-orange-300 to-orange-500"
        : clamped >= 40
          ? "from-amber-300 to-yellow-500"
          : "from-emerald-300 to-cyan-300";

  return (
    <div className="min-w-[120px]">
      <div className="h-2 rounded-full bg-slate-800">
        <div
          className={`h-2 rounded-full bg-gradient-to-r ${color} shadow-[0_0_14px_rgba(34,211,238,0.35)]`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="mt-1 text-xs font-bold text-slate-300">{clamped}/100</div>
    </div>
  );
}
