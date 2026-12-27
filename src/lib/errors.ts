import type { Lang } from "./i18n";

/** Erreur prévue, affichable telle quelle à l'utilisateur dans sa langue. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fr: string,
    public en: string,
    public fields?: Record<string, string>,
  ) {
    super(fr);
  }
  text(lang: Lang) {
    return lang === "en" ? this.en : this.fr;
  }
}
export const notFound = () =>
  new AppError(404, "NOT_FOUND", "Cet élément n'existe pas ou tu n'y as pas accès.", "This item does not exist or you cannot access it.");
export const forbidden = () =>
  new AppError(403, "FORBIDDEN", "Tu n'as pas le droit de faire cette action.", "You are not allowed to do this.");
export const unauthorized = () =>
  new AppError(401, "UNAUTHORIZED", "Connecte-toi pour continuer.", "Log in to continue.");
export const conflict = (fr: string, en: string, code = "CONFLICT") => new AppError(409, code, fr, en);
