"use client";
import { useId, useMemo, type CSSProperties, type Ref } from "react";
import { RIM, sealArt, SOCKET } from "@/lib/seal";
import { CoinArt } from "./seal";

/**
 * Une moitié du sceau, coupée net par le bord de l'écran. Le centre du dessin est exactement sur ce bord :
 * deux écrans côte à côte reforment le cercle. Chaque anneau est un calque, donc il tourne sans redessiner.
 */
export function MeetHalf({ seed, side, className = "", ringClass = "", ref }: { seed: string; side: "BUYER" | "SELLER"; className?: string; ringClass?: string; ref?: Ref<HTMLDivElement> }) {
  const id = "m" + useId().replace(/\W/g, "");
  const art = useMemo(() => sealArt(seed), [seed]);
  const buyer = side === "BUYER", ink = buyer ? "var(--buyer-ink)" : "var(--safe-ink)";
  return (
    <div ref={ref} aria-hidden className={`relative aspect-[1/2] shrink-0 overflow-hidden ${className}`} style={{ "--i": ink } as CSSProperties}>
      <div className={`absolute inset-y-0 aspect-square ${buyer ? "left-0" : "right-0"}`}>
        <svg viewBox="0 0 1000 1000" className="absolute inset-0 size-full"><circle cx="500" cy="500" r={RIM} fill="var(--plate)" stroke="var(--i)" strokeWidth="4" /><circle cx="500" cy="500" r={RIM - 9} pathLength={360} fill="none" stroke="var(--i)" strokeWidth="9" strokeDasharray="0.300 0.700" opacity="0.750" /></svg>
        {art.rings.map((r, k) => (
          <svg key={k} data-ring={k} viewBox="0 0 1000 1000" className={`absolute inset-0 size-full will-change-transform ${ringClass}`} fill="none" stroke="var(--i)" strokeWidth="1">
            <path id={`${id}${k}`} d={r.d} vectorEffect="non-scaling-stroke" />
            {Array.from({ length: r.strands - 1 }, (_, j) => <use key={j} href={`#${id}${k}`} transform={`rotate(${Math.round((j + 1) * r.turn * 100) / 100} 500 500)`} />)}
          </svg>
        ))}
        <svg viewBox="0 0 1000 1000" className="absolute inset-0 size-full"><circle cx="500" cy="500" r={SOCKET} fill="var(--page)" stroke="var(--i)" strokeWidth="4" /><CoinArt /></svg>
      </div>
    </div>
  );
}
