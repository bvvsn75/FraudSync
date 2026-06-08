export function FinanceOrb() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">
      <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="floating-orb absolute inset-8 rounded-full border border-cyan-300/30 bg-gradient-to-br from-emerald-300/20 via-cyan-300/10 to-violet-400/20 shadow-2xl shadow-cyan-500/20">
        <div className="absolute inset-5 rounded-full border border-emerald-300/30" />
        <div className="absolute inset-12 rounded-full border border-violet-300/25" />
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-cyan-200/50 to-transparent" />
        <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent" />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_25%,rgba(255,255,255,0.34),transparent_18%),radial-gradient(circle_at_65%_70%,rgba(34,211,238,0.22),transparent_24%)]" />
      </div>
      <div className="absolute bottom-3 left-1/2 h-8 w-3/4 -translate-x-1/2 rounded-full bg-cyan-400/20 blur-xl" />
    </div>
  );
}
