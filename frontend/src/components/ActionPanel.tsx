"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { ActionResponse, Transaction } from "@/types";

interface ActionPanelProps {
  transaction: Transaction;
  onActionComplete?: () => void;
}

export function ActionPanel({ transaction, onActionComplete }: ActionPanelProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAction(action: string) {
    setLoading(action);
    setError(null);
    setResult(null);

    try {
      let response: ActionResponse;

      if (action === "approve") {
        response = await api.approveRecommended(transaction.transaction_id);
      } else if (action === "hold") {
        response = await api.holdPayment(transaction.transaction_id);
      } else if (action === "release") {
        response = await api.releasePayment(transaction.transaction_id);
      } else if (action === "verify") {
        response = await api.requestVerification(transaction.transaction_id);
      } else {
        response = await api.createCase(transaction.transaction_id);
      }

      setResult(response);
      onActionComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="neo-card p-5">
      <div className="text-xs font-black uppercase tracking-[0.2em] text-amber-200">
        Approval Gate
      </div>
      <h2 className="mt-2 text-lg font-black text-white">Supervised Actions</h2>
      <p className="mt-2 text-sm text-slate-400">
        Analysts can approve recommended fraud operations, hold or release funds,
        request customer verification, and create a fraud case.
      </p>

      <div className="mt-5 grid gap-3">
        <button
          onClick={() => runAction("approve")}
          disabled={loading !== null}
          className="btn btn-primary"
        >
          {loading === "approve"
            ? "Executing..."
            : "Approve Recommended Actions"}
        </button>

        <button
          onClick={() => runAction("hold")}
          disabled={loading !== null}
          className="btn btn-warning"
        >
          {loading === "hold" ? "Holding..." : "Hold Payment"}
        </button>

        <button
          onClick={() => runAction("verify")}
          disabled={loading !== null}
          className="btn btn-secondary"
        >
          {loading === "verify"
            ? "Requesting..."
            : "Request Customer Verification"}
        </button>

        <button
          onClick={() => runAction("case")}
          disabled={loading !== null}
          className="btn btn-secondary"
        >
          {loading === "case" ? "Creating..." : "Create Fraud Case"}
        </button>

        <button
          onClick={() => runAction("release")}
          disabled={loading !== null}
          className="btn btn-danger"
        >
          {loading === "release" ? "Releasing..." : "Release Payment"}
        </button>
      </div>

      {result && (
        <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200 shadow-lg shadow-emerald-950/20">
          <div className="font-bold">Action completed</div>
          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap text-xs">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}
    </div>
  );
}
