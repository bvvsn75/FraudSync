const labels = [
  { label: "Risk Engine", className: "left-[14%] top-[31%]" },
  { label: "Elastic MCP", className: "right-[12%] top-[38%]" },
  { label: "Gemini Agent", className: "left-[22%] bottom-[24%]" },
  { label: "Audit Trail", className: "right-[20%] bottom-[28%]" },
];

const points = [
  "left-[30%] top-[24%]",
  "left-[64%] top-[26%]",
  "left-[74%] top-[48%]",
  "left-[58%] top-[70%]",
  "left-[36%] top-[67%]",
  "left-[21%] top-[49%]",
  "left-[49%] top-[34%]",
  "left-[47%] top-[58%]",
];

export function RotatingFinanceSphere() {
  return (
    <div className="rotating-finance-sphere">
      <div className="sphere-outer-glow" />
      <div className="sphere-orbit sphere-orbit-one" />
      <div className="sphere-orbit sphere-orbit-two" />
      <div className="sphere-orbit sphere-orbit-three" />

      <div className="sphere-body">
        <div className="sphere-surface-grid" />
        <div className="sphere-latitude sphere-latitude-one" />
        <div className="sphere-latitude sphere-latitude-two" />
        <div className="sphere-latitude sphere-latitude-three" />
        <div className="sphere-longitude sphere-longitude-one" />
        <div className="sphere-longitude sphere-longitude-two" />

        {points.map((point, index) => (
          <div
            key={`${point}-${index}`}
            className={`sphere-network-point ${point}`}
          />
        ))}

        <div className="sphere-core" />
      </div>

      {labels.map((item) => (
        <div key={item.label} className={`sphere-label ${item.className}`}>
          {item.label}
        </div>
      ))}
    </div>
  );
}
