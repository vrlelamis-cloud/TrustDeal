import type { Lang } from "./i18n";

/** Montant écrit en toutes lettres, comme sur un chèque : un zéro de trop se voit tout de suite. */
const FR = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const FR_TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
const EN = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** `last` : rien ne suit ce nombre, ou un nom (million). « Cent » et « quatre-vingts » prennent alors un s. */
function fr99(n: number, last: boolean): string {
  if (n < 20) return FR[n];
  if (n < 70) { const u = n % 10, ten = FR_TENS[(n - u) / 10]; return u === 0 ? ten : u === 1 ? `${ten} et un` : `${ten}-${FR[u]}`; }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${FR[n - 60]}`;
  return n === 80 ? (last ? "quatre-vingts" : "quatre-vingt") : `quatre-vingt-${FR[n - 80]}`;
}
function fr999(n: number, last: boolean): string {
  const h = Math.floor(n / 100), r = n % 100;
  const head = h === 0 ? "" : h === 1 ? "cent" : `${FR[h]} cent${r === 0 && last ? "s" : ""}`;
  return [head, r ? fr99(r, last) : ""].filter(Boolean).join(" ");
}
function en999(n: number): string {
  const h = Math.floor(n / 100), r = n % 100, u = r % 10;
  const tail = r === 0 ? "" : r < 20 ? EN[r] : u ? `${EN_TENS[(r - u) / 10]}-${EN[u]}` : EN_TENS[r / 10];
  return [h ? `${EN[h]} hundred` : "", tail].filter(Boolean).join(" and ");
}

/** Nombres entiers de 0 à 999 999 999. */
export function numberWords(n: number, lang: Lang): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError("Nombre hors limites");
  if (n === 0) return lang === "en" ? EN[0] : FR[0];
  const m = Math.floor(n / 1e6), k = Math.floor((n % 1e6) / 1000), u = n % 1000;
  if (lang === "en")
    return [m ? `${en999(m)} million` : "", k ? `${en999(k)} thousand` : "", u ? `${(m || k) && u < 100 ? "and " : ""}${en999(u)}` : ""].filter(Boolean).join(" ");
  return [m ? `${fr999(m, true)} million${m > 1 ? "s" : ""}` : "", k ? (k === 1 ? "mille" : `${fr999(k, false)} mille`) : "", u ? fr999(u, true) : ""].filter(Boolean).join(" ");
}
export function amountWords(n: number, lang: Lang): string {
  if (lang === "en") return `${numberWords(n, lang)} CFA franc${n === 1 ? "" : "s"}`;
  // « un million de francs », mais « un million cinq cent mille francs »
  return `${numberWords(n, lang)} ${n >= 1e6 && n % 1e6 === 0 ? "de " : ""}franc${n < 2 ? "" : "s"} CFA`;
}
