"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RiskBadge } from "@/components/RiskBadge";
import { api } from "@/lib/api";
import { FraudCase } from "@/types";

function evidenceList(evidence: FraudCase["evidence"]): string[] {
  return Array.isArray(evidence) ? evidence : [evidence];
}

export default function CasesPage() {
  const [cases, setCases] = useState<FraudCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadCases() {
    setLoading(true);
    setError(null);

    try {
      setCases(await api.listCases(50));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load cases");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCases();
  }, []);

  return (
    <div className="space-y-6">
      <div className="glass-card flex flex-col gap-4 p-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
            Investigation Reports
          </div>
          <h1 className="mt-2 text-3xl font-black text-white">
            Fraud Case Command Center
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Escalated fraud investigations with linked evidence, analyst
            status, and clickable transaction context.
          </p>
        </div>
        <button className="btn btn-secondary" disabled={loading} onClick={loadCases}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-4">
        {cases.map((fraudCase) => (
          <article key={fraudCase.case_id} className="neo-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs font-bold text-slate-400">
                  {fraudCase.case_id}
                </div>
                <Link
                  href={`/transactions/${fraudCase.transaction_id}`}
                  className="mt-1 block text-xl font-black text-emerald-300 hover:text-emerald-200"
                >
                  {fraudCase.transaction_id}
                </Link>
              </div>
              <RiskBadge risk={fraudCase.risk_level} />
            </div>

            <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
              <div className="soft-card p-3">
                <div className="text-xs text-slate-500">User</div>
                <div className="mt-1 font-semibold text-white">
                  {fraudCase.user_id}
                </div>
              </div>
              <div className="soft-card p-3">
                <div className="text-xs text-slate-500">Status</div>
                <div className="mt-1 font-semibold text-white">
                  {fraudCase.status}
                </div>
              </div>
              <div className="soft-card p-3">
                <div className="text-xs text-slate-500">Created</div>
                <div className="mt-1 font-semibold text-white">
                  {new Date(fraudCase.created_at).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {evidenceList(fraudCase.evidence).map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-100"
                >
                  {item}
                </span>
              ))}
            </div>
          </article>
        ))}

        {!loading && cases.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500">
            No fraud cases found.
          </div>
        )}
      </div>
    </div>
  );
}
