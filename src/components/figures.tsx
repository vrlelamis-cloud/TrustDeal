import type { CSSProperties } from "react";

/** Nombre qui monte jusqu'à sa valeur ; les lecteurs d'écran lisent la valeur exacte. */
export const Count = ({ n }: { n: number }) => <><span className="sr-only">{n}</span><span className="count" style={{ "--to": n } as CSSProperties} aria-hidden /></>;
/** Montant dont les chiffres glissent en place. `max` en rem : la taille baisse seule pour qu'aucun chiffre ne soit coupé. */
export const Rolling = ({ text, max, align = "left" }: { text: string; max: number; align?: "left" | "center" | "right" }) => (
  <><span className="sr-only">{text}</span><span aria-hidden className="block [container-type:inline-size]"><span className={`flex overflow-hidden whitespace-pre leading-tight ${align === "center" ? "justify-center" : align === "right" ? "justify-end" : ""}`} style={{ fontSize: `min(${max}rem, ${Math.floor(154 / text.length)}cqi)` }}>{[...text].map((c, i) => <span key={`${i}${c}`} className="digit" style={{ animationDelay: `${i * 35}ms` }}>{c}</span>)}</span></span></>
);
