interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: "emerald" | "cyan" | "violet" | "rose" | "amber";
}

const accents = {
  emerald: "from-emerald-300/30 to-cyan-300/10 text-emerald-200",
  cyan: "from-cyan-300/30 to-blue-400/10 text-cyan-200",
  violet: "from-violet-300/30 to-fuchsia-400/10 text-violet-200",
  rose: "from-rose-300/30 to-red-400/10 text-rose-200",
  amber: "from-amber-300/30 to-orange-400/10 text-amber-200",
};

export function StatCard({
  title,
  value,
  subtitle,
  accent = "cyan",
}: StatCardProps) {
  return (
    <div className="neo-card glow-border min-w-0 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
            {title}
          </div>
          <div className="mt-3 truncate text-3xl font-black text-white">
            {value}
          </div>
        </div>
        <div
          className={`h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br ${accents[accent]} shadow-lg`}
        />
      </div>
      {subtitle && (
        <div className="mt-3 text-xs leading-5 text-slate-500">{subtitle}</div>
      )}
    </div>
  );
}
