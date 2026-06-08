import { RiskLevel } from "@/types";

interface RiskBadgeProps {
  risk: RiskLevel | string;
}

export function RiskBadge({ risk }: RiskBadgeProps) {
  const style =
    risk === "CRITICAL"
      ? "risk-critical"
      : risk === "HIGH"
        ? "risk-high"
        : risk === "MEDIUM"
          ? "risk-medium"
          : "risk-low";

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-black shadow-lg ${style}`}
    >
      {risk}
    </span>
  );
}
