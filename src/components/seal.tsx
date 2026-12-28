"use client";
import { useId, useMemo, type CSSProperties, type ReactNode } from "react";
import type { PayTiming, TransactionStatus } from "@/generated/prisma/enums";
import { COIN_X, dial as dialAngles, RIM, sealArt, sealState, SOCKET, type Place, type SealArt } from "@/lib/seal";

type Side = "left" | "right";
export type SealTone = "live" | "done" | "blocked" | "void";
export type SealMood = "idle" | "wait" | "busy" | "ok" | "error";

/** Pièce d'or : l'argent, et rien d'autre. Le F et le cordon sont gravés. */
export const CoinArt = ({ plain = false }: { plain?: boolean }) => (
  <>
    <circle cx="500" cy="500" r="150" fill="var(--coin)" />
    <circle cx="500" cy="500" r="137" fill="none" stroke="var(--coin-line)" strokeWidth="13" strokeDasharray="4.5 7.460" opacity="0.6" />
    <circle cx="500" cy="500" r="118" fill="none" stroke="var(--coin-line)" strokeWidth="3" opacity="0.7" />
    {!plain && <path d="M467 566V438h74M467 501h60" fill="none" stroke="var(--coin-ink)" strokeWidth="27" strokeLinecap="round" strokeLinejoin="round" />}
  </>
);

function Plate({ art, id, side, lit, here, mini, turns }: { art: SealArt; id: string; side: Side; lit: number; here: boolean; mini: boolean; turns?: number[] }) {
  return (
    <g className={`plate ${side}`} data-here={here}>
      {!mini && here && <g clipPath={`url(#${id}${side})`} transform="translate(0 12)"><circle className="edge" cx="500" cy="500" r={RIM} /></g>}
      <g clipPath={`url(#${id}${side})`}>
        <circle className="face" cx="500" cy="500" r={RIM} />
        {!mini && here && <circle className="ticks" cx="500" cy="500" r={RIM - 9} pathLength={360} />}
        {here && art.rings.map((_, k) => <g key={k} className="ring" data-k={k} data-lit={k < lit} style={{ "--k": k, ...(turns && { "--turn": `${turns[k]}deg` }) } as CSSProperties}><use href={`#${id}${k}`} /></g>)}
        <circle className="hole" cx="500" cy="500" r={mini ? SOCKET - 20 : SOCKET} />
        </g>
      {!here && <g clipPath={`url(#${id}disc)`}><path className="missing" d={art.cut} /></g>}
    </g>
  );
}

type SealProps = {
  seed: string;
  /** Anneaux allumés : le même nombre des deux côtés, ou un nombre par moitié [acheteur, vendeur]. */
  lit?: number | [number, number]; place?: Place | null; gap?: number; tone?: SealTone; mood?: SealMood;
  /** Moitié absente : simple pointillé (l'acheteur n'a pas encore accepté). */
  buyer?: boolean; seller?: boolean;
  /** Fond partagé par la même coupe, bleu à gauche et vert à droite. */
  ground?: boolean; mini?: boolean; className?: string; children?: ReactNode; intro?: boolean;
  /** Les anneaux tournent comme un cadran quand la graine change. */
  dial?: boolean;
  /** Une seule moitié dessinée : chaque moitié devient un calque que l'on peut déplacer sans tout redessiner. */
  only?: Side | "seam";
};

/** Le sceau d'une vente. Décoratif : le texte à côté dit toujours la même chose. */
export function Seal({ seed, lit = 4, place = null, gap = 0, tone = "live", mood = "idle", buyer = true, seller = true, ground = false, mini = false, intro = false, dial = false, only, className = "", children }: SealProps) {
  const id = "g" + useId().replace(/\W/g, "");
  const art = useMemo(() => sealArt(seed), [seed]), turns = useMemo(() => (dial ? dialAngles(seed) : undefined), [dial, seed]);
  const plate = { art, id, mini, turns }, [litLeft, litRight] = typeof lit === "number" ? [lit, lit] : lit;
  return (
    <svg viewBox="0 0 1000 1000" className={`seal ${mini ? "mini" : ""} ${className}`} data-tone={tone} data-mood={mood} data-intro={intro} style={{ "--gap": `${gap}px`, "--coin-x": `${place ? COIN_X[place] - 500 : 0}px` } as CSSProperties} aria-hidden="true">
      <defs>
        <clipPath id={`${id}left`}><path d={art.left} /></clipPath>
        <clipPath id={`${id}right`}><path d={art.right} /></clipPath>
        {art.rings.map((r, k) => (
          <g key={k} id={`${id}${k}`}><path id={`${id}p${k}`} d={r.d} vectorEffect={mini ? undefined : "non-scaling-stroke"} />{!mini && Array.from({ length: r.strands - 1 }, (_, j) => <use key={j} href={`#${id}p${k}`} transform={`rotate(${Math.round((j + 1) * r.turn * 100) / 100} 500 500)`} />)}</g>
        ))}
      </defs>
      {ground && <><path className="ground-right" d="M-4000-4000H5000V5000H-4000z" /><path className="ground-left" d={art.ground} /></>}
      {(!only || only === "left") && <Plate {...plate} side="left" lit={litLeft} here={buyer} />}
      {(!only || only === "right") && <Plate {...plate} side="right" lit={litRight} here={seller} />}
      {!mini && (!only || only === "seam") && <g className="seam" data-on={tone === "done" || mood === "ok"}><g clipPath={`url(#${id}disc)`}><path d={art.cut} /></g><circle cx="500" cy="500" r={RIM + 1} /></g>}
      {!mini && <clipPath id={`${id}disc`}><circle cx="500" cy="500" r={RIM} /></clipPath>}
      {place && <g className="coin" data-place={place}>{mini ? <><circle className="coin-gap" cx="500" cy="500" r="190" /><circle className="coin-disc" cx="500" cy="500" r="150" /></> : <><circle className="coin-gap" cx="500" cy="500" r="166" /><CoinArt /></>}</g>}
      {children}
    </svg>
  );
}

/** Sceau d'une vente réelle, dans l'état où elle se trouve. */
export function DealSeal({ seed, status, timing = null, ...p }: { seed: string; status: TransactionStatus; timing?: PayTiming | null; ground?: boolean; mini?: boolean; className?: string; intro?: boolean; mood?: SealMood }) {
  const s = sealState(status, timing);
  return <Seal seed={seed} lit={s.lit} place={s.place} gap={p.mini ? (s.gap ? 26 : 0) : s.gap} tone={s.tone} buyer={s.buyerHere} mood={!p.mini && status === "PAYMENT_PROCESSING" ? "wait" : "idle"} {...p} />;
}
