import { useId } from "react";
import { Coin, Defs, Half, LEFT, RIGHT } from "./shield-art";

/** Animation de marque. Chaque moitié s'emboîte quand sa part est faite ; la pièce est alors tenue au centre. */
export type ShieldState = "idle" | "busy" | "ok" | "error";
type P = { left?: boolean; right?: boolean; coin?: boolean; state?: ShieldState; intro?: boolean; orbit?: boolean; size?: number; className?: string };

export function TrustShield({ left = true, right = true, coin = left && right, state = "idle", intro = false, orbit = false, size = 128, className = "" }: P) {
  const id = "s" + useId().replace(/\W/g, "");
  const arc = (front: boolean) => <path d={front ? "M-14 54A64 17 0 0 0 114 54" : "M-14 54A64 17 0 0 1 114 54"} fill="none" stroke={`url(#${id}o)`} strokeWidth={front ? 2.2 : 1.2} strokeLinecap="round" />;
  return (
    <svg viewBox="-18 -14 136 128" width={size} height={size} className={`shield ${className}`} data-left={left} data-right={right} data-coin={coin} data-state={state} data-intro={intro} aria-hidden="true">
      <Defs id={id} />
      <defs>
        <linearGradient id={id + "o"}><stop offset="0" stopColor="#4a86f7" /><stop offset="0.5" stopColor="#f0b93a" /><stop offset="1" stopColor="#2fbf6b" /></linearGradient>
        <clipPath id={id + "k"}><path d={LEFT} /><path d={RIGHT} /></clipPath>
      </defs>
      <ellipse className="ground" cx="50" cy="109" rx="34" ry="4.500" />
      {orbit && <g className="orbit">{arc(false)}</g>}
      <circle className="halo" cx="50" cy="50" r="60" fill="none" stroke="#f0b93a" strokeWidth="2.500" />
      <g className="half left"><Half id={id} side="left" /></g>
      <g className="half right"><Half id={id} side="right" /></g>
      <g clipPath={`url(#${id}k)`}><path className="sweep" d="M-46 -10H-22L-52 110H-76Z" fill="#fff" fillOpacity="0.450" /></g>
      <g className="coin"><Coin id={id} mark={state === "ok" ? "check" : "F"} drawn={state === "ok"} /></g>
      {orbit && <g className="orbit">{arc(true)}</g>}
    </svg>
  );
}

/** Rosace gravée, comme sur les billets de banque. `turn` : elle avance d'un cran à chaque étape. */
export function Rosette({ className = "", turn = 0 }: { className?: string; turn?: number }) {
  return (
    <svg viewBox="-200 -200 400 400" aria-hidden="true" className={`pointer-events-none absolute -z-10 transition-transform duration-[1200ms] ease-settle ${className}`} style={{ transform: `rotate(${turn * 11}deg)` }}>
      <g fill="none" stroke="var(--engrave)" strokeWidth="0.8">
        {Array.from({ length: 20 }, (_, i) => <ellipse key={i} rx="196" ry="92" transform={`rotate(${i * 9})`} />)}
        {Array.from({ length: 12 }, (_, i) => <ellipse key={`b${i}`} rx="104" ry="58" transform={`rotate(${i * 15})`} />)}
      </g>
    </svg>
  );
}
/** Nombre qui monte jusqu'à sa valeur ; les lecteurs d'écran lisent la valeur exacte. */
export const Count = ({ n }: { n: number }) => <><span className="sr-only">{n}</span><span className="count" style={{ "--to": n } as React.CSSProperties} aria-hidden /></>;
/** Montant dont les chiffres glissent en place. `max` en rem : la taille baisse seule pour qu'aucun chiffre ne soit coupé. */
export const Rolling = ({ text, max }: { text: string; max: number }) => (
  <><span className="sr-only">{text}</span><span aria-hidden className="block [container-type:inline-size]"><span className="flex overflow-hidden whitespace-pre leading-tight" style={{ fontSize: `min(${max}rem, ${Math.floor(158 / text.length)}cqi)` }}>{[...text].map((c, i) => <span key={`${i}${c}`} className="digit" style={{ animationDelay: `${i * 35}ms` }}>{c}</span>)}</span></span></>
);
