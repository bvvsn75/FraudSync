import { Transaction } from "@/types";

interface LatencyPanelProps {
  transactions: Transaction[];
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;

  return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
}

export function LatencyPanel({ transactions }: LatencyPanelProps) {
  const latencies = transactions
    .map((tx) => tx.scoring_latency_ms)
    .filter((value) => typeof value === "number");

  const p50 = percentile(latencies, 50);
  const p95 = percentile(latencies, 95);
  const p99 = percentile(latencies, 99);

  const average =
    latencies.length > 0
      ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length
      : 0;

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <LatencyCard title="Scoring p50" value={`${p50.toFixed(3)} ms`} />
      <LatencyCard title="Scoring p95" value={`${p95.toFixed(3)} ms`} />
      <LatencyCard title="Scoring p99" value={`${p99.toFixed(3)} ms`} />
      <LatencyCard title="Average" value={`${average.toFixed(3)} ms`} />
    </div>
  );
}

function LatencyCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="neo-card p-5">
      <div className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">
        {title}
      </div>
      <div className="mt-3 text-2xl font-black text-white">{value}</div>
      <div className="mt-3 h-2 rounded-full bg-slate-800">
        <div className="h-2 w-2/3 rounded-full bg-gradient-to-r from-emerald-300 to-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.45)]" />
      </div>
      <div className="mt-2 text-xs text-slate-500">
        Fraud scoring hot-path latency
      </div>
    </div>
  );
}
