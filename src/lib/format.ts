import type { Lang } from "./i18n";

/** 50000 → « 50 000 FCFA ». Entiers uniquement. */
export function formatXaf(amount: number, lang: Lang = "fr"): string {
  if (!Number.isSafeInteger(amount)) throw new Error("Montant FCFA non entier");
  return `${new Intl.NumberFormat(lang === "en" ? "en-GB" : "fr-FR").format(amount).replace(/\u202f/g, "\u00a0")}\u00a0FCFA`;
}

const TZ = "Africa/Douala";
export function formatDate(d: Date | string, lang: Lang = "fr"): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", {
    day: "numeric", month: "long", year: "numeric", timeZone: TZ,
  }).format(new Date(d));
}
export function formatDateTime(d: Date | string, lang: Lang = "fr"): string {
  const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));
  return lang === "en" ? `${formatDate(d, lang)}, ${time}` : `${formatDate(d, lang)} à ${time.replace(":", "h")}`;
}

/** Accepte « 50 000 FCFA », « 50.000 » ou « 50k » ; garde un nombre propre. */
export const digits = (s: string) => (/\d\s*k\s*$/i.test(s) ? `${s.replace(/\D/g, "")}000` : s.replace(/\D/g, "")).slice(0, 9);
export const spaced = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
