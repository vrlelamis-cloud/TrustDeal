import { db } from "@/lib/db";
import { audit } from "./audit";
import { notify } from "./notify";
import { sendAlertEmail } from "./notify/outbox";
import { hit } from "./rate-limit";

export type AlertKind = "login_burst" | "signup_wave" | "server_errors" | "webhook_forged" | "payment_mismatch" | "admin_sensitive";
/** Ce que l'équipe lit. Aucune donnée personnelle : le détail se consulte dans l'administration. */
export const ALERTS: Record<AlertKind, { fr: string; en: string }> = {
  login_burst: { fr: "Plusieurs échecs de connexion en peu de temps", en: "Several failed logins in a short time" },
  signup_wave: { fr: "100 inscriptions en une heure", en: "100 sign-ups in one hour" },
  server_errors: { fr: "Erreurs répétées sur le site", en: "Repeated errors on the site" },
  webhook_forged: { fr: "Faux messages de paiement refusés", en: "Forged payment messages refused" },
  payment_mismatch: { fr: "Montant de paiement différent de celui attendu", en: "Payment amount differs from the expected one" },
  admin_sensitive: { fr: "Action sensible d'un administrateur", en: "Sensitive administrator action" },
};

/** Journal, notification aux administrateurs et email si ALERT_EMAIL est défini. Ne casse jamais l'appel en cours. */
export async function raise(kind: AlertKind, metadata: Record<string, string | number> = {}) {
  try {
    await audit({ action: `alert.${kind}`, metadata });
    const admins = await db.user.findMany({ where: { role: "ADMIN", status: "ACTIVE", permissions: { has: "AUDIT_READ" } }, select: { id: true }, take: 20 });
    for (const a of admins) await notify(a.id, "SECURITY_ALERT", "", "/admin#alertes", ALERTS[kind]);
    await sendAlertEmail(ALERTS[kind].fr);
  } catch (e) { console.error("[alerte]", kind, (e as Error).message); }
}
/** Compte un événement et alerte une seule fois quand le seuil est atteint dans la fenêtre. */
export async function watch(kind: AlertKind, threshold: number, windowSec: number, subject: string) {
  try {
    if ((await hit({ name: `alert-${kind}`, max: threshold, windowSec }, subject)) === threshold) await raise(kind, { seuil: threshold, minutes: Math.round(windowSec / 60) });
  } catch (e) { console.error("[alerte]", kind, (e as Error).message); }
}
export const recentAlerts = () => db.auditLog.findMany({ where: { action: { in: (Object.keys(ALERTS) as AlertKind[]).map((k) => `alert.${k}`) } }, orderBy: { createdAt: "desc" }, take: 5 });
