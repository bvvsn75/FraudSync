const steps = ["Detect", "Investigate", "Recommend", "Approve", "Execute", "Audit"];

interface AgentWorkflowStepsProps {
  activeStep?: number;
}

export function AgentWorkflowSteps({ activeStep = 2 }: AgentWorkflowStepsProps) {
  return (
    <div className="glass-card p-5">
      <div className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">
        Agent Workflow Pipeline
      </div>
      <div className="relative mt-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <div className="absolute left-4 right-4 top-1/2 hidden h-px -translate-y-1/2 bg-gradient-to-r from-emerald-300/40 via-cyan-300/40 to-violet-300/30 xl:block" />
        {steps.map((step, index) => {
          const active = index <= activeStep;

          return (
            <div
              key={step}
              className={`relative rounded-2xl border px-3 py-4 text-center text-xs font-black uppercase tracking-wide shadow-lg backdrop-blur-xl ${
                active
                  ? "border-emerald-300/40 bg-gradient-to-br from-emerald-400/20 to-cyan-400/10 text-emerald-100 shadow-emerald-950/30"
                  : "border-slate-700/70 bg-slate-950/55 text-slate-500"
              }`}
            >
              <div className="mx-auto mb-3 flex h-8 w-8 items-center justify-center rounded-full border border-current/40 bg-slate-950/70 shadow-[0_0_18px_currentColor]">
                <div className="h-2 w-2 rounded-full bg-current" />
              </div>
              {step}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-400">
        The agent recommends. The analyst approves. The system audits every action.
      </p>
    </div>
  );
}
