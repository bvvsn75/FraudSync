import Link from "next/link";
import { RiskBadge } from "@/components/RiskBadge";
import { RiskMeter } from "@/components/RiskMeter";
import { StatusPill } from "@/components/StatusPill";
import { Transaction } from "@/types";

interface TransactionTableProps {
  transactions: Transaction[];
  title?: string;
}

export function TransactionTable({
  transactions,
  title = "Transactions",
}: TransactionTableProps) {
  return (
    <div className="glass-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
        <div>
          <h2 className="text-lg font-black text-white">{title}</h2>
          <div className="mt-1 text-xs text-slate-500">
            Live fraud terminal with clickable investigations
          </div>
        </div>
        <div className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-200">
          {transactions.length} rows
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full table-fixed text-left text-sm md:table-auto">
          <thead className="bg-slate-950/90 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">Txn ID</th>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Beneficiary</th>
              <th className="px-5 py-3">Risk</th>
              <th className="px-5 py-3">Score</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Latency</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800">
            {transactions.map((tx) => (
              <tr
                key={tx.transaction_id}
                className="group transition hover:bg-cyan-400/[0.045]"
              >
                <td className="relative px-5 py-4">
                  <div
                    className={`absolute bottom-3 left-0 top-3 w-1 rounded-r-full ${
                      tx.risk_level === "CRITICAL"
                        ? "bg-rose-400"
                        : tx.risk_level === "HIGH"
                          ? "bg-orange-400"
                          : tx.risk_level === "MEDIUM"
                            ? "bg-amber-400"
                            : "bg-emerald-400"
                    }`}
                  />
                  <Link
                    href={`/transactions/${tx.transaction_id}`}
                    className="font-mono text-xs font-black text-emerald-300 transition group-hover:text-cyan-200"
                  >
                    {tx.transaction_id}
                  </Link>
                </td>
                <td className="px-5 py-4 text-slate-300">{tx.user_id}</td>
                <td className="px-5 py-4 font-semibold text-white">
                  {tx.currency} {tx.amount.toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-4 text-slate-300">
                  {tx.beneficiary_id}
                </td>
                <td className="px-5 py-4">
                  <RiskBadge risk={tx.risk_level} />
                </td>
                <td className="px-5 py-4 text-white">
                  <RiskMeter score={tx.risk_score} />
                </td>
                <td className="px-5 py-4 text-slate-300">
                  <StatusPill status={tx.status} />
                </td>
                <td className="px-5 py-4 text-slate-400">
                  {tx.scoring_latency_ms} ms
                </td>
              </tr>
            ))}

            {transactions.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                  No transactions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
