"use client";

import { useEffect, useMemo, useState } from "react";
import { LatencyPanel } from "@/components/LatencyPanel";
import { StatCard } from "@/components/StatCard";
import { TransactionTable } from "@/components/TransactionTable";
import { api } from "@/lib/api";
import { Transaction } from "@/types";

export default function MetricsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadMetrics() {
    setLoading(true);
    setError(null);

    try {
      setTransactions(await api.listTransactions(100));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load metrics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMetrics();
  }, []);

  const summary = useMemo(() => {
    const highRisk = transactions.filter((tx) =>
      ["HIGH", "CRITICAL"].includes(tx.risk_level)
    );
    const critical = transactions.filter((tx) => tx.risk_level === "CRITICAL");
    const held = transactions.filter((tx) => tx.status.includes("HELD"));

    return {
      highRisk: highRisk.length,
      critical: critical.length,
      held: held.length,
      reviewedShare:
        transactions.length === 0
          ? 0
          : Math.round((highRisk.length / transactions.length) * 100),
    };
  }, [transactions]);

  return (
    <div className="space-y-6">
      <div className="glass-card flex flex-col gap-4 p-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
            Observability Board
          </div>
          <h1 className="mt-2 text-3xl font-black text-white">
            Latency & Risk Metrics
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Fraud scoring latency and operational risk distribution across the
            latest indexed transactions.
          </p>
        </div>
        <button
          className="btn btn-secondary"
          disabled={loading}
          onClick={loadMetrics}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      <LatencyPanel transactions={transactions} />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="neo-card p-5">
          <div className="text-sm font-black text-emerald-200">
            Hot Path: deterministic fraud scoring
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Low-latency rules and scoring decide allow, review, or hold before
            the agent performs deeper investigation.
          </p>
        </div>
        <div className="neo-card p-5">
          <div className="text-sm font-black text-cyan-200">
            Agent Path: Gemini + Elastic investigation
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Gemini reasons over Elastic-backed context, recommends actions, and
            waits for analyst approval before workflow execution.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <StatCard
          title="High Risk Share"
          value={`${summary.reviewedShare}%`}
          subtitle="High or critical transactions"
          accent="cyan"
        />
        <StatCard
          title="High Risk"
          value={summary.highRisk}
          subtitle="Review queue volume"
          accent="amber"
        />
        <StatCard
          title="Critical"
          value={summary.critical}
          subtitle="Immediate response volume"
          accent="rose"
        />
        <StatCard
          title="Held"
          value={summary.held}
          subtitle="Payment hold status"
          accent="violet"
        />
      </section>

      <TransactionTable
        transactions={transactions}
        title="Latency by Transaction"
      />
    </div>
  );
}
