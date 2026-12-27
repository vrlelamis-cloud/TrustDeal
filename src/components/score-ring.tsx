import { Count } from "./trust-shield";
const R = 52, C = 2 * Math.PI * R;
export function ScoreRing({ score, size = 168 }: { score: number; size?: number }) {
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--sunken)" strokeWidth="9" />
        {score > 0 && <circle cx="60" cy="60" r={R} fill="none" stroke="var(--safe)" strokeWidth="9" strokeLinecap="round" className="ring-fill" strokeDasharray={`${(C * score) / 100} ${C}`} />}
      </svg>
      <p className="amount leading-none" style={{ fontSize: size * 0.27 }}><Count n={score} /><span className="text-soft" style={{ fontSize: Math.max(12.5, size * 0.11) }}>/100</span></p>
    </div>
  );
}
