"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import {
  GeminiInvestigationResponse,
  Transaction,
  WorkflowRun,
} from "@/types";

interface GeminiAgentPanelProps {
  transaction: Transaction;
  onWorkflowComplete?: () => void;
}

export function GeminiAgentPanel({
  transaction,
  onWorkflowComplete,
}: GeminiAgentPanelProps) {
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<GeminiInvestigationResponse | null>(null);
  const [workflow, setWorkflow] = useState<WorkflowRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runGeminiAgent() {
    setLoading(true);
    setError(null);
    setWorkflow(null);

    try {
      const data = await api.geminiInvestigate(transaction.transaction_id);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gemini investigation failed");
    } finally {
      setLoading(false);
    }
  }

  async function approveAndExecute() {
    if (!result) return;

    setExecuting(true);
    setError(null);

    try {
      const actions = result.gemini_agent_result.recommended_actions;

      const workflowResult = await api.executeWorkflow(
        transaction.transaction_id,
        "demo_analyst",
        actions
      );

      setWorkflow(workflowResult);
      onWorkflowComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Workflow execution failed");
    } finally {
      setExecuting(false);
    }
  }

  const agent = result?.gemini_agent_result;

  return (
    <div className="glass-card glow-border p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white">
            Complete Gemini FraudOps Agent
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Phase 5 completes the agent loop: Gemini investigates, recommends
            actions, waits for human approval, then executes the fraud workflow.
          </p>
        </div>

        <div className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-300 shadow-lg shadow-emerald-950/30">
          Complete Agent
        </div>
      </div>

      <button
        onClick={runGeminiAgent}
        disabled={loading || executing}
        className="btn btn-primary mt-5 w-full"
      >
        {loading ? "Running Gemini Agent..." : "Run Gemini Agent"}
      </button>

      {error && (
        <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {result && agent && (
        <div className="mt-6 space-y-5">
          <section className="rounded-2xl border border-sky-500/20 bg-sky-500/10 p-4 shadow-inner shadow-sky-500/10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-sky-300">
                  Gemini Status
                </div>
                <div className="mt-1 text-sm font-bold text-white">
                  {result.gemini_status === "live"
                    ? "Live Gemini reasoning"
                    : "Safe Local Agent Mode"}
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500">Model</div>
                <div className="font-mono text-xs text-slate-300">
                  {result.model}
                </div>
              </div>
            </div>

            {result.gemini_error && (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                {result.gemini_error}
              </div>
            )}

            <div className="mt-3 text-xs text-slate-500">
              Agent latency: {result.latency_ms} ms
            </div>
          </section>

          <section className="neo-card p-4">
            <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
              Executive Summary
            </div>
            <p className="mt-2 text-sm font-semibold text-white">
              {agent.executive_summary}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Metric
                label="Risk Confidence"
                value={`${Math.round(agent.risk_confidence * 100)}%`}
              />
              <Metric
                label="Human Approval"
                value={agent.human_approval_required ? "Required" : "Not Required"}
              />
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">Fraud Story</h3>
            <p className="mt-3 rounded-2xl border border-slate-800 bg-slate-950 p-4 text-sm leading-6 text-slate-300">
              {agent.fraud_story}
            </p>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">Analyst Reasoning</h3>
            <div className="mt-3 space-y-2">
              {agent.analyst_reasoning.map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-rose-500/20 bg-gradient-to-br from-rose-500/15 to-slate-950 p-3 text-sm text-rose-100 shadow-lg shadow-rose-950/20"
                >
                  {item}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">
              Customer-Safe Message
            </h3>
            <div className="mt-3 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-slate-950 p-4 text-sm text-emerald-100 shadow-lg shadow-emerald-950/20">
              {agent.customer_safe_message}
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-white">
              Gemini Recommended Actions
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {agent.recommended_actions.map((action) => (
                <span
                  key={action}
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-300 shadow-lg shadow-emerald-950/20"
                >
                  {action}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-slate-950 p-4 shadow-2xl shadow-amber-950/20">
            <div className="text-sm font-bold text-amber-200">
              Human Approval Gate
            </div>
            <p className="mt-2 text-sm text-amber-100/80">
              The agent cannot execute financial actions automatically. Analyst
              approval is required before hold, case creation, notification, or
              escalation.
            </p>

            <button
              onClick={approveAndExecute}
              disabled={executing}
              className="btn btn-warning mt-4 w-full"
            >
              {executing
                ? "Executing Agent Workflow..."
                : "Approve & Execute Gemini Actions"}
            </button>
          </section>

          {workflow && (
            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="text-sm font-bold text-emerald-200">
                Agent Workflow Completed
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <Metric label="Workflow ID" value={workflow.workflow_id} />
                <Metric label="Status" value={workflow.status} />
                <Metric
                  label="Latency"
                  value={`${workflow.latency_ms.toFixed(3)} ms`}
                />
                <Metric
                  label="Executed"
                  value={workflow.executed_actions.length.toString()}
                />
              </div>

              <div className="mt-4">
                <div className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                  Executed Actions
                </div>

                <div className="mt-2 flex flex-wrap gap-2">
                  {workflow.executed_actions.map((action) => (
                    <span
                      key={action}
                      className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300"
                    >
                      {action}
                    </span>
                  ))}
                </div>
              </div>

              {workflow.failed_actions.length > 0 && (
                <div className="mt-4">
                  <div className="text-xs font-bold uppercase tracking-widest text-rose-300">
                    Failed Actions
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {workflow.failed_actions.map((action) => (
                      <span
                        key={action}
                        className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-bold text-rose-300"
                      >
                        {action}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <section>
            <h3 className="text-sm font-bold text-white">
              Elastic MCP Tool Mapping
            </h3>
            <div className="mt-3 space-y-3">
              {agent.elastic_mcp_mapping.map((tool) => (
                <div key={tool.phase3_tool} className="soft-card flex gap-3 p-3">
                  <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-sky-300 shadow-[0_0_16px_rgba(125,211,252,0.8)]" />
                  <div className="min-w-0">
                    <div className="break-all font-mono text-xs font-bold text-sky-300">
                      {tool.elastic_mcp_tool}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Local tool: {tool.phase3_tool}
                    </div>
                    <div className="mt-2 text-xs text-slate-400">
                      {tool.purpose}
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
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 shadow-inner shadow-white/5">
      <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 break-all font-black text-white">{value}</div>
    </div>
  );
}
