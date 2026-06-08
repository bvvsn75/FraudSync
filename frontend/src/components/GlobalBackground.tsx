import { RotatingFinanceSphere } from "@/components/RotatingFinanceSphere";

export function GlobalBackground() {
  return (
    <div aria-hidden="true" className="global-scene">
      <div className="scene-grid" />
      <RotatingFinanceSphere />
      <div className="scene-beam scene-beam-one" />
      <div className="scene-beam scene-beam-two" />
      <div className="scene-glow scene-glow-emerald" />
      <div className="scene-glow scene-glow-violet" />
      <div className="scene-readability-overlay" />
    </div>
  );
}
