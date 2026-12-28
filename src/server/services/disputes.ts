import type { DisputeOutcome, DisputeReason } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { conflict, notFound } from "@/lib/errors";
import { isUuid } from "../api";
import { audit } from "../audit";
import { reference } from "../crypto";
import { assertOwnFiles } from "../files";
import { notify } from "../notify";
import type { SessionUser } from "../session";
import { requestOutflow } from "./payments";
import { publicName } from "./transactions";
import { transition } from "./transitions";
import { refreshTrustScore } from "./trustscore";

export const ACTIVE = ["OPEN", "UNDER_REVIEW", "INFO_REQUIRED"] as const;
const url = (id: string) => `/litiges/${id}`;
const participantOf = (id: string): Prisma.DisputeWhereInput => ({ transaction: { OR: [{ sellerId: id }, { buyerId: id }] } });

export async function openDispute(user: SessionUser, transactionId: string, input: { reason: DisputeReason; description: string; evidenceIds: string[] }) {
  const t = isUuid(transactionId) ? await db.transaction.findFirst({ where: { id: transactionId, OR: [{ sellerId: user.id }, { buyerId: user.id }] }, include: { product: true } }) : null;
  if (!t) throw notFound();
  const by = t.sellerId === user.id ? "SELLER" : "BUYER";
  const d = await db.$transaction(async (tx) => {
    await transition(tx, { id: t.id, from: t.status, to: "DISPUTED", timing: t.payTiming, by, actorId: user.id, data: { statusBeforeDispute: t.status } });
    const files = await assertOwnFiles(tx, input.evidenceIds, user.id, "DISPUTE_EVIDENCE");
    const row = await tx.dispute.create({
      data: {
        reference: reference("LT"), transactionId: t.id, openedById: user.id, reason: input.reason, description: input.description,
        evidence: { create: files.map((fileId) => ({ fileId, uploadedById: user.id })) },
      },
    });
    await audit({ action: "dispute.opened", actorId: user.id, targetType: "Dispute", targetId: row.id }, tx);
    return row;
  });
  for (const u of [t.sellerId, t.buyerId]) await notify(u, "DISPUTE_OPENED", t.product.name, url(d.id));
  return { id: d.id, reference: d.reference };
}

export async function listDisputes(user: SessionUser) {
  const rows = await db.dispute.findMany({
    where: participantOf(user.id), orderBy: { createdAt: "desc" }, take: 100,
    include: { transaction: { select: { reference: true, product: { select: { name: true } } } } },
  });
  return rows.map((d) => ({ id: d.id, reference: d.reference, status: d.status, reason: d.reason, createdAt: d.createdAt, product: d.transaction.product.name, transaction: d.transaction.reference }));
}

export async function getDispute(user: SessionUser, id: string, asAdmin = false) {
  if (!isUuid(id)) throw notFound();
  const d = await db.dispute.findFirst({
    where: { id, ...(asAdmin ? {} : participantOf(user.id)) },
    include: {
      transaction: { include: { product: { include: { photos: { select: { id: true } } } }, seller: true, buyer: true, delivery: true, payments: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { firstName: true, lastName: true } } } },
      evidence: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!d) throw notFound();
  const t = d.transaction;
  const who = (uid: string) => (uid === t.sellerId ? ("SELLER" as const) : ("BUYER" as const));
  return {
    id: d.id, reference: d.reference, status: d.status, reason: d.reason, description: d.description, outcome: d.outcome, decisionNote: d.decisionNote,
    createdAt: d.createdAt, resolvedAt: d.resolvedAt, openedBy: who(d.openedById), active: (ACTIVE as readonly string[]).includes(d.status),
    myRole: t.sellerId === user.id ? ("SELLER" as const) : ("BUYER" as const),
    messages: d.messages.map((m) => ({ id: m.id, body: m.body, createdAt: m.createdAt, by: m.fromAdmin ? ("ADMIN" as const) : who(m.authorId), name: m.fromAdmin ? "TrustDeal" : publicName(m.author) })),
    evidence: d.evidence.map((e) => ({ id: e.id, fileId: e.fileId, by: who(e.uploadedById), createdAt: e.createdAt })),
    transaction: {
      id: t.id, reference: t.reference, status: t.status, product: t.product.name, description: t.product.description, receiptConditions: t.receiptConditions,
      totalPaidXaf: t.totalPaidXaf, sellerNetXaf: t.sellerNetXaf, seller: publicName(t.seller), buyer: t.buyer && publicName(t.buyer),
      photoIds: t.product.photos.map((p) => p.id), shippedAt: t.delivery?.shippedAt ?? null, carrier: t.delivery?.carrier ?? null, trackingNumber: t.delivery?.trackingNumber ?? null,
      wasShipped: t.statusBeforeDispute === "SHIPPED", payTiming: t.payTiming, declaredMethod: t.declaredMethod, declaredRef: t.declaredRef, sellerPaidAt: t.sellerPaidAt,
      outflow: t.payments.filter((p) => p.kind !== "COLLECTION").map((p) => ({ id: p.id, kind: p.kind, status: p.status })),
    },
  };
}

export async function addMessage(user: SessionUser, id: string, input: { body: string; evidenceIds: string[] }) {
  const d = isUuid(id) ? await db.dispute.findFirst({ where: { id, ...participantOf(user.id) }, include: { transaction: { include: { product: true } } } }) : null;
  if (!d) throw notFound();
  await db.$transaction(async (tx) => {
    // Une réponse à une demande d'informations remet le dossier à l'examen
    const { count } = await tx.dispute.updateMany({ where: { id, status: { in: [...ACTIVE] } }, data: d.status === "INFO_REQUIRED" ? { status: "UNDER_REVIEW" } : { updatedAt: new Date() } });
    if (!count) throw conflict("Ce litige est terminé.", "This dispute is closed.");
    const files = await assertOwnFiles(tx, input.evidenceIds, user.id, "DISPUTE_EVIDENCE");
    await tx.disputeMessage.create({ data: { disputeId: id, authorId: user.id, body: input.body } });
    if (files.length) await tx.disputeEvidence.createMany({ data: files.map((fileId) => ({ disputeId: id, fileId, uploadedById: user.id })) });
  });
  const t = d.transaction;
  await notify(t.sellerId === user.id ? t.buyerId : t.sellerId, "DISPUTE_UPDATED", t.product.name, url(id));
}

const notifyParties = async (id: string) => {
  const d = await db.dispute.findUniqueOrThrow({ where: { id }, include: { transaction: { include: { product: true } } } });
  for (const u of [d.transaction.sellerId, d.transaction.buyerId]) await notify(u, "DISPUTE_UPDATED", d.transaction.product.name, url(id));
};

/** Un administrateur ne juge jamais une transaction où il est lui-même partie. */
async function forAdmin(admin: SessionUser, id: string) {
  const d = isUuid(id) ? await db.dispute.findUnique({ where: { id }, include: { transaction: true } }) : null;
  if (!d) throw notFound();
  if ([d.transaction.sellerId, d.transaction.buyerId].includes(admin.id))
    throw conflict("Tu es partie à cette transaction : un autre administrateur doit la traiter.", "You are a party to this deal: another administrator must handle it.");
  return d;
}

export async function adminSetStatus(admin: SessionUser, id: string, status: "UNDER_REVIEW" | "INFO_REQUIRED", message: string) {
  await forAdmin(admin, id);
  await db.$transaction(async (tx) => {
    const { count } = await tx.dispute.updateMany({ where: { id, status: { in: [...ACTIVE] } }, data: { status } });
    if (!count) throw conflict("Ce litige est déjà tranché.", "This dispute has already been decided.");
    await tx.disputeMessage.create({ data: { disputeId: id, authorId: admin.id, fromAdmin: true, body: message } });
    await tx.adminAction.create({ data: { adminId: admin.id, action: `dispute.${status.toLowerCase()}`, targetType: "Dispute", targetId: id, reason: message } });
  });
  await notifyParties(id);
}

/**
 * Consigne la décision, puis demande l'opération au prestataire.
 * La transaction ne passe à « versé » ou « remboursé » que lorsque le prestataire le confirme.
 */
export async function adminResolve(admin: SessionUser, id: string, outcome: DisputeOutcome, reason: string) {
  const d = await forAdmin(admin, id);
  const timing = d.transaction.payTiming, resume = outcome === "RESUME_TRANSACTION", end = outcome === "CANCEL_DEAL" ? "CANCELLED" as const : outcome === "COMPLETE_DEAL" ? "COMPLETED" as const : null;
  // Sans argent gardé, l'équipe ne peut ni verser ni rembourser ; avec un prestataire, elle ne peut pas clore sans opération
  if (!resume && !!timing !== !!end) throw conflict("Cette décision n'existe pas pour cette vente.", "This decision does not exist for this deal.", "OUTCOME_NOT_ALLOWED");
  const final = resume || !!end;
  await db.$transaction(async (tx) => {
    const { count } = await tx.dispute.updateMany({
      where: { id, status: { in: [...ACTIVE] } },
      data: { status: final ? "CLOSED" : "RESOLVED", outcome, decisionNote: reason, resolvedAt: new Date(), closedAt: final ? new Date() : null },
    });
    if (!count) throw conflict("Ce litige est déjà tranché.", "This dispute has already been decided.");
    if (resume) await transition(tx, { id: d.transactionId, from: "DISPUTED", to: d.transaction.statusBeforeDispute!, timing, by: "ADMIN", actorId: admin.id, note: "Litige clos : la transaction reprend", data: { statusBeforeDispute: null } });
    if (end) await transition(tx, { id: d.transactionId, from: "DISPUTED", to: end, timing, by: "ADMIN", actorId: admin.id, note: "Décision de l'équipe", data: end === "CANCELLED" ? { cancelledAt: new Date(), cancelReason: "Décision de l'équipe TrustDeal" } : {} });
    await tx.adminAction.create({ data: { adminId: admin.id, action: "dispute.resolved", targetType: "Dispute", targetId: id, reason, details: { outcome } } });
    await audit({ action: "dispute.resolved", actorId: admin.id, actorType: "ADMIN", targetType: "Dispute", targetId: id, metadata: { outcome } }, tx);
  });
  await notifyParties(id);
  if (end === "COMPLETED") for (const u of [d.transaction.sellerId, d.transaction.buyerId]) if (u) await refreshTrustScore(u);
  if (!final)
    await requestOutflow(d.transactionId, outcome === "REFUND_BUYER" ? "REFUND" : "PAYOUT").catch((e) => console.error("[litige] opération à relancer", (e as Error).message));
}
