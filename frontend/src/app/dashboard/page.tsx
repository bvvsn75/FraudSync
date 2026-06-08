"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentWorkflowSteps } from "@/components/AgentWorkflowSteps";
import { LatencyPanel } from "@/components/LatencyPanel";
import { StatCard } from "@/components/StatCard";
import { TransactionTable } from "@/components/TransactionTable";
import { api } from "@/lib/api";
import { Transaction } from "@/types";

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [alerts, setAlerts] = useState<Transaction[]>([]);
  const [criticalAlerts, setCriticalAlerts] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [systemMessage, setSystemMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);

    try {
      const [txs, fraudAlerts, critical] = await Promise.all([
        api.listTransactions(50),
        api.getFraudAlerts(50),
        api.getCriticalAlerts(50),
      ]);

      setTransactions(txs);
      setAlerts(fraudAlerts);
      setCriticalAlerts(critical);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const averageRisk = useMemo(() => {
    if (transactions.length === 0) return 0;
    const total = transactions.reduce((sum, tx) => sum + tx.risk_score, 0);
    return Math.round(total / transactions.length);
  }, [transactions]);

  const heldPayments = useMemo(
    () => transactions.filter((tx) => tx.status.includes("HELD")).length,
    [transactions]
  );

  async function runSetup(action: "init" | "reset") {
    setLoading(true);
    setError(null);
    setSystemMessage(null);

    try {
      const response =
        action === "init" ? await api.initSystem() : await api.resetSystem();
      setSystemMessage(response.message);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup action failed");
    } finally {
      setLoading(false);
    }
  }

  async function simulate(kind: "normal" | "fraud") {
    setLoading(true);
    setError(null);
    setSystemMessage(null);

    try {
      if (kind === "normal") {
        const tx = await api.simulateNormal();
        setSystemMessage(`Created normal transaction ${tx.transaction_id}.`);
      } else {
        const result = await api.simulateFraud();
        setSystemMessage(
          `Created fraud transaction ${result.transaction.transaction_id}.`
        );
      }

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-7">
      <section className="relative -mx-4 overflow-hidden px-4 py-10 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 2xl:-mx-10 2xl:px-10">
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/30 to-transparent" />
        <div className="relative max-w-6xl">
            <div className="flex flex-wrap gap-2">
              {["Gemini Agent", "Elastic MCP", "Human Approval", "Audit Safe"].map(
                (badge) => (
                  <span
                    key={badge}
                    className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-black text-cyan-100"
                  >
                    {badge}
                  </span>
                )
              )}
            </div>
            <h1 className="mt-6 text-4xl font-black text-white md:text-6xl">
              <span className="gradient-text">FraudOps Sentinel</span>
            </h1>
            <p className="mt-4 text-xl font-semibold text-cyan-100 md:text-2xl">
              Agentic AI command center for real-time financial fraud operations.
            </p>
            <p className="mt-5 max-w-4xl text-base leading-7 text-slate-300">
              Detect suspicious payments, investigate with Elastic-backed
              context, reason with Gemini, and execute human-approved fraud
              workflows with full auditability.
            </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-4 py-2 text-sm font-black text-emerald-100">
              From fraud alert to explainable action.
            </div>
            <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-bold text-cyan-100">
              Full auditability across every action
            </div>
          </div>
        </div>
      </section>

      <AgentWorkflowSteps activeStep={3} />

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-black text-white">Operations Console</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Live transaction monitoring, risk triage, fraud alerts, and analyst
            action workflows.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => runSetup("init")}
          >
            Init Demo Data
          </button>
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => runSetup("reset")}
          >
            Reset Data
          </button>
          <button
            className="btn btn-primary"
            disabled={loading}
            onClick={() => simulate("normal")}
          >
            Simulate Normal
          </button>
          <button
            className="btn btn-danger"
            disabled={loading}
            onClick={() => simulate("fraud")}
          >
            Simulate Fraud
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {systemMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          {systemMessage}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard
          title="Live Transactions"
          value={transactions.length}
          subtitle="Indexed transaction events"
          accent="cyan"
        />
        <StatCard
          title="Fraud Alerts"
          value={alerts.length}
          subtitle="High and critical risk"
          accent="amber"
        />
        <StatCard
          title="Critical Alerts"
          value={criticalAlerts.length}
          subtitle="Immediate analyst review"
          accent="rose"
        />
        <StatCard
          title="Held Payments"
          value={heldPayments}
          subtitle="Human approval queue"
          accent="violet"
        />
        <StatCard
          title="Average Risk"
          value={`${averageRisk}/100`}
          subtitle="Across latest transactions"
          accent="emerald"
        />
        <StatCard
          title="Agent Ready"
          value="Gemini"
          subtitle="Elastic context plus approval gate"
          accent="cyan"
        />
      </section>

      <LatencyPanel transactions={transactions} />

      <TransactionTable transactions={alerts} title="Fraud Alerts" />
      <TransactionTable transactions={transactions} title="Live Transactions" />
    </div>
  );
}
