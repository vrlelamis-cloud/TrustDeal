import type { ReportReason } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { audit } from "../audit";
import { hit } from "../rate-limit";
import type { SessionUser } from "../session";
import { reconcilePayments } from "./payments";
import { closeSilent } from "./transactions";

export async function listNotifications(user: SessionUser, take = 50) {
  return db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take });
}
export const unreadCount = (userId: string) => db.notification.count({ where: { userId, readAt: null } });
export const markRead = (user: SessionUser, id?: string) =>
  db.notification.updateMany({ where: { userId: user.id, readAt: null, ...(id ? { id } : {}) }, data: { readAt: new Date() } });

export async function createReport(user: SessionUser, input: { reason: ReportReason; description: string; transactionId?: string }) {
  let reportedId: string | null = null;
  if (input.reason === "TRUSTSCORE_CORRECTION") reportedId = user.id;
  else if (input.transactionId) {
    const t = await db.transaction.findFirst({ where: { id: input.transactionId, OR: [{ sellerId: user.id }, { buyerId: user.id }] } });
    if (!t) throw notFound();
    reportedId = t.sellerId === user.id ? t.buyerId : t.sellerId;
  }
  const r = await db.report.create({ data: { reporterId: user.id, reportedId, transactionId: input.transactionId, reason: input.reason, description: input.description } });
  await audit({ action: "report.created", actorId: user.id, targetType: "Report", targetId: r.id });
  return { id: r.id };
}

/** Sans tâche planifiée (Vercel gratuit) : la visite d'un membre la déclenche, au plus une fois toutes les 10 minutes. */
export async function maintenanceIfDue() {
  try { if ((await hit({ name: "maintenance", max: 1, windowSec: 600 }, "all")) === 1) await maintenance(); }
  catch (e) { console.error("[maintenance]", (e as Error).message); }
}

/** À lancer toutes les 5 à 10 minutes (voir docs/DEPLOIEMENT.md). */
export async function maintenance() {
  const now = new Date();
  const payments = await reconcilePayments();
  const closed = await closeSilent();
  const expired = await db.transactionInvitation.updateMany({ where: { status: "ACTIVE", expiresAt: { lt: now } }, data: { status: "EXPIRED" } });
  await db.session.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.authToken.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - 864e5) } } });
  await db.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.outboxMessage.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 30 * 864e5) } } });
  await db.notification.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 180 * 864e5) } } });
  // Photos envoyées mais jamais utilisées
  await db.storedFile.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 864e5) }, productId: null, evidence: null, verification: null } });
  return { payments, closed, expiredInvitations: expired.count };
}
