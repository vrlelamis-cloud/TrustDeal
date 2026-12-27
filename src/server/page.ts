import { cookies } from "next/headers";
import { forbidden, notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { AdminPermission } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { LANG_COOKIE, makeT, toLang } from "@/lib/i18n";
import { cookieName, readSession } from "./session";

export const currentUser = cache(async () => readSession((await cookies()).get(cookieName())?.value));

export const getLang = cache(async () => {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  return c ? toLang(c) : toLang((await currentUser())?.locale);
});
export const i18n = cache(async () => { const lang = await getLang(); return { lang, t: makeT(lang) }; });

export async function requireUser(next?: string) {
  const user = await currentUser();
  if (!user) redirect(next ? `/connexion?next=${encodeURIComponent(next)}` : "/connexion");
  return user;
}
/** Contrôle fait sur le serveur, page par page : masquer un lien ne protège rien. */
export async function requireAdmin(permission?: AdminPermission) {
  const user = await requireUser();
  if (user.role !== "ADMIN" || (permission && !user.permissions.includes(permission))) forbidden();
  return user;
}
export async function load<R>(p: Promise<R>): Promise<R> {
  try { return await p; } catch (e) {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  }
}
export const pageParam = (v: unknown) => Math.max(1, Math.floor(Number(v)) || 1);
/** Redirection interne uniquement. */
export const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])[\w\-/.?=&%]*$/.test(v) ? v : "/accueil");
