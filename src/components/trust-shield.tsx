/** Animation de marque. Chaque moitié s'emboîte quand sa part est faite ; la pièce est alors tenue au centre. */
export type ShieldState = "idle" | "busy" | "ok" | "error";
type P = { left?: boolean; right?: boolean; coin?: boolean; state?: ShieldState; intro?: boolean; size?: number; className?: string };

export function TrustShield({ left = true, right = true, coin = left && right, state = "idle", intro = false, size = 128, className = "" }: P) {
  return (
    <svg viewBox="-8 -8 64 64" width={size} height={size} className={`shield ${className}`} data-left={left} data-right={right} data-coin={coin} data-state={state} data-intro={intro} aria-hidden="true">
      <circle className="halo" cx="24" cy="24" r="31" fill="none" stroke="#4ade80" strokeWidth="1.6" />
      <g className="half left"><path d="M24 3.500v9.500a10 10 0 0 0 0 10.500 10 10 0 0 1 0 10.500v10.500C13.900 40.600 7 33.200 7 22.800V9.200Z" fill="#3b7cf6" stroke="#3b7cf6" strokeWidth="2.400" strokeLinejoin="round" /></g>
      <g className="half right"><path d="M24 3.500 41 9.200v13.600c0 10.400-6.900 17.800-17 21.700V34a10 10 0 0 0 0-10.500 10 10 0 0 1 0-10.500Z" fill="#22b35a" stroke="#22b35a" strokeWidth="2.400" strokeLinejoin="round" /></g>
      <path className="seam" d="M24 2.500V13a10 10 0 0 0 0 10.500 10 10 0 0 1 0 10.500v11.500" fill="none" stroke="#fff" strokeWidth="2.200" />
      <g className="coin">
        <circle cx="24" cy="23.500" r="7.400" fill="#fff" stroke="#102a56" strokeWidth="1.200" />
        {state === "ok" ? <path className="draw" pathLength={1} d="m20.300 23.700 2.700 2.700 4.900-5.500" fill="none" stroke="#11713a" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
          : <path d="M21.900 27.600v-8.200h4.700M21.900 23.500h3.800" fill="none" stroke="#102a56" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}

/** Rosace gravée, comme sur les billets de banque. `turn` : elle avance d'un cran à chaque étape. */
export function Rosette({ className = "", turn = 0 }: { className?: string; turn?: number }) {
  return (
    <svg viewBox="-200 -200 400 400" aria-hidden="true" className={`pointer-events-none absolute -z-10 transition-transform duration-[1200ms] ease-settle ${className}`} style={{ transform: `rotate(${turn * 11}deg)` }}>
      <g fill="none" stroke="#fff" strokeOpacity="0.13" strokeWidth="0.8">
        {Array.from({ length: 20 }, (_, i) => <ellipse key={i} rx="196" ry="92" transform={`rotate(${i * 9})`} />)}
        {Array.from({ length: 12 }, (_, i) => <ellipse key={`b${i}`} rx="104" ry="58" transform={`rotate(${i * 15})`} />)}
      </g>
    </svg>
  );
}
/** Nombre qui monte jusqu'à sa valeur ; les lecteurs d'écran lisent la valeur exacte. */
export const Count = ({ n }: { n: number }) => <><span className="sr-only">{n}</span><span className="count" style={{ "--to": n } as React.CSSProperties} aria-hidden /></>;
/** Montant dont les chiffres glissent en place, comme un compteur. */
export const Rolling = ({ text }: { text: string }) => (
  <><span className="sr-only">{text}</span><span aria-hidden className="inline-flex overflow-hidden whitespace-pre">{[...text].map((c, i) => <span key={`${i}${c}`} className="digit" style={{ animationDelay: `${i * 35}ms` }}>{c}</span>)}</span></>
);
