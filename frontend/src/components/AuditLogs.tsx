import { AuditLog } from "@/types";

interface AuditLogsProps {
  logs: AuditLog[];
}

export function AuditLogs({ logs }: AuditLogsProps) {
  return (
    <div className="neo-card p-5">
      <div className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200">
        Audit Safe
      </div>
      <h2 className="mt-2 text-lg font-black text-white">Audit Logs</h2>

      <div className="mt-4 space-y-3">
        {logs.map((log) => (
          <div key={log.audit_id} className="soft-card p-4">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <div className="font-bold text-white">{log.action}</div>
                <div className="mt-1 text-sm text-slate-400">{log.details}</div>
              </div>
              <div className="text-xs text-slate-500">
                {new Date(log.timestamp).toLocaleString()}
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-500">Actor: {log.actor}</div>
          </div>
        ))}

        {logs.length === 0 && (
          <div className="text-sm text-slate-500">No audit logs yet.</div>
        )}
      </div>
    </div>
  );
}
