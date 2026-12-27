export type Lang = "fr" | "en";
/** Chaque texte est écrit avec sa traduction : t("Bonjour", "Hello"). Rien ne peut manquer. */
export type T = (fr: string, en: string) => string;
export const makeT = (lang: Lang): T => (fr, en) => (lang === "en" ? en : fr);
export const LANG_COOKIE = "td_lang";
export const THEME_COOKIE = "td_theme";
export const toLang = (v: string | null | undefined): Lang => (v?.toLowerCase() === "en" ? "en" : "fr");
