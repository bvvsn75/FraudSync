"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ActionPanel } from "@/components/ActionPanel";
import { AgentInvestigationPanel } from "@/components/AgentInvestigationPanel";
import { AgentWorkflowSteps } from "@/components/AgentWorkflowSteps";
import { AnalystNotes } from "@/components/AnalystNotes";
import { AuditLogs } from "@/components/AuditLogs";
import { TimelinePanel } from "@/components/TimelinePanel";
import { api } from "@/lib/api";
import { AnalystNote, AuditLog, TransactionTimeline } from "@/types";
import { GeminiAgentPanel } from "@/components/GeminiAgentPanel";

export default function TransactionDetailPage() {
  const params = useParams<{ transactionId: string }>();
  const transactionId = params.transactionId;
  const [timeline, setTimeline] = useState<TransactionTimeline | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [notes, setNotes] = useState<AnalystNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [timelineResponse, auditResponse, notesResponse] =
        await Promise.all([
          api.getTimeline(transactionId),
          api.getAuditLogs(transactionId),
          api.getAnalystNotes(transactionId),
        ]);

      setTimeline(timelineResponse);
      setLogs(auditResponse);
      setNotes(notesResponse);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load transaction detail"
      );
    } finally {
      setLoading(false);
    }
  }, [transactionId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading && !timeline) {
    return <div className="text-sm text-slate-400">Loading investigation...</div>;
  }

  if (error && !timeline) {
    return (
      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
        {error}
      </div>
    );
  }

  if (!timeline) {
    return <div className="text-sm text-slate-400">Transaction not found.</div>;
  }

  return (
    <div className="space-y-6">
      <section className="glass-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
              AI Investigation Cockpit
            </div>
            <h1 className="mt-2 text-3xl font-black text-white">
              Transaction {timeline.transaction.transaction_id}
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-400">
              Evidence, Gemini reasoning, Elastic MCP-style tool trace, human
              approval, and audit logs in one supervised workflow.
            </p>
          </div>
          <div className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-black text-emerald-200">
            Human approval required
          </div>
        </div>
      </section>

      <AgentWorkflowSteps activeStep={2} />

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-6">
          <TimelinePanel timeline={timeline} />
        </div>

        <aside className="space-y-6">
          <GeminiAgentPanel
            transaction={timeline.transaction}
            onWorkflowComplete={loadData}
          />
          <AgentInvestigationPanel transaction={timeline.transaction} />
          <ActionPanel
            transaction={timeline.transaction}
            onActionComplete={loadData}
          />
          <AnalystNotes
            transactionId={timeline.transaction.transaction_id}
            notes={notes}
            onSaved={loadData}
          />
          <AuditLogs logs={logs} />
        </aside>
      </div>
    </div>
  );
}
