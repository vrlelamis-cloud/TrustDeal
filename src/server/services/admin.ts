import type { FeePayer } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isDemoMode } from "@/lib/env";
import { conflict, notFound } from "@/lib/errors";
import { DONE, FUNDS_HELD } from "@/lib/status";
import { audit } from "../audit";
import type { SessionUser } from "../session";
import { getSettings } from "../settings";
import { requestOutflow } from "./payments";

/** Tout vient de la base. En réel, les transactions de démo sont exclues. */
export async function stats() {
  const scope: Prisma.TransactionWhereInput = isDemoMode() ? {} : { isDemo: false };
  const paid: Prisma.TransactionWhereInput = { ...scope, status: { in: [...FUNDS_HELD, "PAYOUT_CONFIRMED"] }, payTiming: null };
  const [users, transactions, volume, commissions, disputes, completed, reports, identities, byStatus] = await Promise.all([
    db.user.count({ where: { status: { not: "DELETED" }, ...(isDemoMode() ? {} : { isDemo: false }) } }),
    db.transaction.count({ where: scope }),
    db.transaction.aggregate({ where: paid, _sum: { priceXaf: true } }),
    db.transaction.aggregate({ where: { ...scope, status: "PAYOUT_CONFIRMED" }, _sum: { commissionXaf: true } }),
    db.dispute.count({ where: { transaction: scope, status: { in: ["OPEN", "UNDER_REVIEW", "INFO_REQUIRED"] } } }),
    db.transaction.count({ where: { ...scope, status: { in: [...DONE] } } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.userVerification.count({ where: { type: "IDENTITY", status: "PENDING" } }),
    db.transaction.groupBy({ by: ["status"], where: scope, _count: true }),
  ]);
  const declared = await db.transaction.aggregate({ where: { ...scope, status: "COMPLETED" }, _sum: { priceXaf: true } });
  return {
    declaredXaf: declared._sum.priceXaf ?? 0, users, transactions, volumeXaf: volume._sum.priceXaf ?? 0, commissionsXaf: commissions._sum.commissionXaf ?? 0,
    disputes, completed, reports, identities, byStatus: byStatus.map((s) => ({ status: s.status, count: s._count })),
  };
}

const TAKE = 20;
const paged = async <R>(page: number, rows: (skip: number, take: number) => Promise<R[]>, count: () => Promise<number>) => {
  const [items, total] = await Promise.all([rows((page - 1) * TAKE, TAKE), count()]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / TAKE)) };
};
const like = (q: string) => ({ contains: q, mode: "insensitive" as const });

export const listUsers = (q: string, page: number) => {
  const where: Prisma.UserWhereInput = q ? { OR: [{ email: like(q) }, { firstName: like(q) }, { lastName: like(q) }] } : {};
  return paged(page, (skip, take) => db.user.findMany({
    where, skip, take, orderBy: { createdAt: "desc" },
    select: { id: true, email: true, firstName: true, lastName: true, city: true, role: true, status: true, isDemo: true, emailVerifiedAt: true, createdAt: true, trustScore: { select: { score: true } }, _count: { select: { sales: true, purchases: true } } },
  }), () => db.user.count({ where }));
};
export const listAllTransactions = (q: string, page: number) => {
  const where: Prisma.TransactionWhereInput = q ? { OR: [{ reference: like(q) }, { product: { name: like(q) } }] } : {};
  return paged(page, (skip, take) => db.transaction.findMany({
    where, skip, take, orderBy: { createdAt: "desc" },
    select: { id: true, reference: true, status: true, totalPaidXaf: true, commissionXaf: true, isDemo: true, payTiming: true, createdAt: true, product: { select: { name: true } }, seller: { select: { firstName: true, lastName: true } }, buyer: { select: { firstName: true, lastName: true } } },
  }), () => db.transaction.count({ where }));
};
export const getAdminTransaction = async (id: string) => {
  const t = await db.transaction.findUnique({
    where: { id },
    include: { product: true, seller: true, buyer: true, events: { orderBy: { seq: "asc" } }, payments: { orderBy: { createdAt: "asc" }, include: { events: true } }, delivery: true, disputes: true, reports: true },
  });
  if (!t) throw notFound();
  return t;
};
export const listPayments = (page: number) =>
  paged(page, (skip, take) => db.payment.findMany({ skip, take, orderBy: { createdAt: "desc" }, include: { transaction: { select: { id: true, reference: true, status: true } } } }), () => db.payment.count());
export const listAllDisputes = (page: number) =>
  paged(page, (skip, take) => db.dispute.findMany({ skip, take, orderBy: [{ resolvedAt: { sort: "desc", nulls: "first" } }, { createdAt: "asc" }], include: { transaction: { select: { reference: true, totalPaidXaf: true, product: { select: { name: true } } } } } }), () => db.dispute.count());
export const listReports = (page: number) =>
  paged(page, (skip, take) => db.report.findMany({ skip, take, orderBy: [{ status: "asc" }, { createdAt: "desc" }], include: { reporter: { select: { id: true, firstName: true, lastName: true } }, reported: { select: { id: true, firstName: true, lastName: true } }, transaction: { select: { id: true, reference: true } } } }), () => db.report.count());
export const listAudit = (page: number) =>
  paged(page, (skip, take) => db.auditLog.findMany({ skip, take, orderBy: { createdAt: "desc" } }), () => db.auditLog.count());
export const listAdminActions = (targetType?: string, targetId?: string) =>
  db.adminAction.findMany({ where: { targetType, targetId }, orderBy: { createdAt: "desc" }, take: 50, include: { admin: { select: { firstName: true, lastName: true } } } });
export const pendingIdentities = () =>
  db.userVerification.findMany({ where: { type: "IDENTITY", status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 50, include: { user: { select: { firstName: true, lastName: true, email: true } } } });

export async function setSuspended(admin: SessionUser, userId: string, suspend: boolean, reason: string) {
  await db.$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({ where: { id: userId, role: "USER", status: suspend ? "ACTIVE" : "SUSPENDED" }, data: { status: suspend ? "SUSPENDED" : "ACTIVE" } });
    if (!count) throw conflict("Ce compte ne peut pas être modifié ainsi.", "This account cannot be changed this way.");
    if (suspend) await tx.session.deleteMany({ where: { userId } });
    await tx.adminAction.create({ data: { adminId: admin.id, action: suspend ? "user.suspended" : "user.reactivated", targetType: "User", targetId: userId, reason } });
  });
}

export async function reviewReport(admin: SessionUser, id: string, status: "REVIEWED" | "DISMISSED", reason: string) {
  await db.$transaction(async (tx) => {
    const { count } = await tx.report.updateMany({ where: { id, status: "OPEN" }, data: { status, resolution: reason } });
    if (!count) throw conflict("Ce signalement est déjà traité.", "This report has already been handled.");
    await tx.adminAction.create({ data: { adminId: admin.id, action: `report.${status.toLowerCase()}`, targetType: "Report", targetId: id, reason } });
  });
}

/** Le nouveau taux ne s'applique qu'aux transactions créées ensuite : les montants existants sont figés. */
export async function updateSettings(admin: SessionUser, input: { commissionBps: number; defaultFeePayer: FeePayer; invitationHours: number; reason: string }) {
  const before = await getSettings();
  const { reason, ...value } = input;
  await db.$transaction(async (tx) => {
    await tx.appSetting.upsert({ where: { key: "platform" }, create: { key: "platform", value }, update: { value } });
    await tx.adminAction.create({ data: { adminId: admin.id, action: "settings.updated", targetType: "AppSetting", targetId: "platform", reason, details: { before, after: value } } });
  });
}

/** Relance un versement ou un remboursement échoué. Les règles métier et l'index unique s'appliquent toujours. */
export async function retryOutflow(admin: SessionUser, paymentId: string, reason: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw notFound();
  if (p.kind === "COLLECTION" || p.status === "CONFIRMED") throw conflict("Cette opération ne peut pas être relancée.", "This operation cannot be retried.");
  await db.adminAction.create({ data: { adminId: admin.id, action: "payment.retried", targetType: "Payment", targetId: paymentId, reason } });
  await audit({ action: "payment.retried", actorId: admin.id, actorType: "ADMIN", targetType: "Payment", targetId: paymentId });
  return requestOutflow(p.transactionId, p.kind);
}
