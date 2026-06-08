"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { AgentInvestigation, Transaction } from "@/types";

interface AgentInvestigationPanelProps {
  transaction: Transaction;
}

export function AgentInvestigationPanel({
  transaction,
}: AgentInvestigationPanelProps) {
  const [loading, setLoading] = useState(false);
  const [investigation, setInvestigation] =
    useState<AgentInvestigation | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runInvestigation() {
    setLoading(true);
    setError(null);

    try {
      const result = await api.investigateTransaction(
        transaction.transaction_id
      );
      setInvestigation(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Investigation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="neo-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-white">
            Elastic Investigation Agent
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Phase 3 runs Elastic-style tools over transaction, login, device,
            beneficiary, fraud-case, and memory indexes. In Phase 4, Gemini will
            call these through Elastic MCP.
          </p>
        </div>

        <div className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
          Phase 3
        </div>
      </div>

      <button
        onClick={runInvestigation}
        disabled={loading}
        className="btn btn-primary mt-5 w-full"
      >
        {loading ? "Investigating..." : "Run Elastic Investigation"}
      </button>

      {error && (
        <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {investigation && (
        <div className="mt-6 space-y-5">
          <section className="soft-card p-4">
            <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
              Verdict
            </div>
            <div className="mt-2 text-sm font-semibold text-white">
              {investigation.verdict}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Metric
                label="Confidence"
                value={`${Math.round(investigation.confidence * 100)}%`}
              />
              <Metric
                label="Summary Saved"
                value={investigation.summary_saved ? "Yes" : "No"}
              />
            </div>

            {investigation.summary_id && (
              <div className="mt-3 text-xs text-slate-500">
                Memory ID: {investigation.summary_id}
              </div>
            )}
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">Evidence</h3>
            <div className="mt-3 space-y-2">
              {investigation.evidence.map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-100"
                >
                  {item}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">
              Recommended Actions
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {investigation.recommended_actions.map((action) => (
                <span
                  key={action}
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300"
                >
                  {action}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">
              Elastic MCP Tool Trace
            </h3>
            <div className="mt-3 space-y-3">
              {investigation.elastic_tools_used.map((tool) => (
                <div key={tool.tool_name} className="soft-card flex gap-3 p-3">
                  <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-emerald-300 shadow-[0_0_16px_rgba(110,231,183,0.8)]" />
                  <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="break-all font-mono text-xs font-bold text-emerald-300">
                      {tool.tool_name}
                    </div>
                    <div className="rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-400">
                      {tool.latency_ms} ms
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-slate-400">
                    {tool.output_summary}
                  </div>

                  {tool.error && (
                    <div className="mt-2 text-xs text-rose-300">
                      {tool.error}
                    </div>
                  )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">
              Agent Timeline Summary
            </h3>
            <div className="mt-3 space-y-3">
              {investigation.timeline.map((item, index) => (
                <div key={`${item.type}-${index}`} className="flex gap-3">
                  <div
                    className={`mt-1 h-3 w-3 rounded-full ${
                      item.severity === "critical"
                        ? "bg-rose-500"
                        : item.severity === "high"
                        ? "bg-orange-400"
                        : item.severity === "medium"
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                    }`}
                  />
                  <div className="flex-1 border-b border-slate-800 pb-3">
                    <div className="text-sm font-bold text-white">
                      {item.title}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {item.description}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600">
                      {item.timestamp
                        ? new Date(item.timestamp).toLocaleString()
                        : "No timestamp"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 font-black text-white">{value}</div>
    </div>
  );
}
