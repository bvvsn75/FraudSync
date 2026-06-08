import { RiskBadge } from "@/components/RiskBadge";
import { TransactionTimeline } from "@/types";

interface TimelinePanelProps {
  timeline: TransactionTimeline;
}

export function TimelinePanel({ timeline }: TimelinePanelProps) {
  const tx = timeline.transaction;

  return (
    <div className="space-y-5">
      <div className="glass-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
              Transaction Evidence
            </div>
            <h1 className="mt-2 text-2xl font-black text-white">
              Investigation Timeline
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Transaction {tx.transaction_id}
            </p>
          </div>
          <RiskBadge risk={tx.risk_level} />
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <Metric label="Amount" value={`${tx.currency} ${tx.amount.toLocaleString("en-IN")}`} />
          <Metric label="Risk Score" value={`${tx.risk_score}/100`} />
          <Metric label="Beneficiary" value={tx.beneficiary_id} />
          <Metric label="Latency" value={`${tx.scoring_latency_ms} ms`} />
        </div>
      </div>

      <div className="neo-card p-5">
        <h2 className="text-lg font-black text-white">Evidence Timeline</h2>

        <div className="mt-5 space-y-4">
          <TimelineItem
            title="Transaction initiated"
            description={`${tx.user_id} initiated ${tx.currency} ${tx.amount.toLocaleString(
              "en-IN"
            )} transfer to ${tx.beneficiary_id} from ${tx.location}.`}
            time={tx.timestamp}
          />

          {timeline.login_events.map((event) => (
            <TimelineItem
              key={event.event_id}
              title={
                event.is_new_device
                  ? "New device login detected"
                  : "Login event detected"
              }
              description={`Device ${event.device_id}, IP ${event.ip}, location ${event.location}, success: ${event.success}`}
              time={event.timestamp}
              danger={event.is_new_device || !event.success}
            />
          ))}

          {timeline.device_events.map((event) => (
            <TimelineItem
              key={event.device_id}
              title="Device reputation check"
              description={`Device reputation score ${event.device_reputation_score}. Linked users: ${event.linked_users.join(
                ", "
              ) || "none"}. Linked cases: ${
                event.linked_fraud_cases.join(", ") || "none"
              }.`}
              time={event.first_seen}
              danger={event.device_reputation_score >= 75}
            />
          ))}

          {timeline.beneficiary_events.map((event) => (
            <TimelineItem
              key={event.beneficiary_id}
              title="Beneficiary mule-pattern check"
              description={`Mule score ${
                event.mule_score
              }. Received from ${
                event.received_from_users_30min
              } users in 30 minutes. Total received ${tx.currency} ${event.total_received_30min.toLocaleString(
                "en-IN"
              )}.`}
              time={event.last_activity}
              danger={event.mule_score >= 80}
            />
          ))}
        </div>
      </div>

      <div className="neo-card p-5">
        <h2 className="text-lg font-black text-white">Triggered Rules</h2>

        <div className="mt-4 flex flex-wrap gap-2">
          {tx.triggered_rules.map((rule) => (
            <span
              key={rule}
              className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-bold text-rose-300"
            >
              {rule}
            </span>
          ))}

          {tx.triggered_rules.length === 0 && (
            <span className="text-sm text-slate-500">No risk rules triggered.</span>
          )}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="soft-card min-w-0 p-4 shadow-inner shadow-white/5">
      <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 truncate text-xl font-black text-white">{value}</div>
    </div>
  );
}

function TimelineItem({
  title,
  description,
  time,
  danger,
}: {
  title: string;
  description: string;
  time: string;
  danger?: boolean;
}) {
  return (
    <div className="flex gap-4">
      <div
        className={`mt-1 h-4 w-4 shrink-0 rounded-full shadow-[0_0_18px_currentColor] ${
          danger ? "bg-rose-400 text-rose-400" : "bg-emerald-400 text-emerald-400"
        }`}
      />
      <div className="flex-1 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4">
        <div className="font-bold text-white">{title}</div>
        <div className="mt-1 text-sm text-slate-400">{description}</div>
        <div className="mt-2 text-xs text-slate-600">
          {new Date(time).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
