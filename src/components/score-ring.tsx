import { Count } from "./figures";
/** Cadran de 100 traits gravés, comme le bord du sceau : un trait par point. À l'encre, car un score faible ne doit pas paraître bon. */
export function ScoreRing({ score, size = 168 }: { score: number; size?: number }) {
  const ring = { cx: 60, cy: 60, r: 52, fill: "none", pathLength: 100, strokeLinejoin: "bevel" as const };
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle {...ring} stroke="var(--line)" strokeWidth="8" strokeDasharray="0.450 0.550" />
        {score > 0 && <circle {...ring} className="enter" stroke="var(--ink)" strokeWidth="12" strokeDasharray={`${"0.45 0.55 ".repeat(score)}0 100`} />}
      </svg>
      <p className="amount leading-none" style={{ fontSize: size * 0.27 }}><Count n={score} /><span className="text-soft" style={{ fontSize: Math.max(12.5, size * 0.11) }}>/100</span></p>
    </div>
  );
}
