import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { env, isDemoMode } from "@/lib/env";
import { AppError, conflict, notFound } from "@/lib/errors";
import { computeBreakdown } from "@/lib/money";
import { CLOSED, IN_PROGRESS } from "@/lib/status";
import type { CreateTransactionInput } from "@/lib/validation";
import { isUuid } from "../api";
import { audit } from "../audit";
import { randomToken, reference } from "../crypto";
import { assertOwnFiles } from "../files";
import { notify } from "../notify";
import { sendEmail } from "../notify/outbox";
import type { SessionUser } from "../session";
import { getSettings } from "../settings";
import { link, requestOutflow } from "./payments";
import { transition } from "./transitions";
import { getTrustScore, refreshTrustScore } from "./trustscore";

const needEmail = (u: SessionUser) => {
  if (!u.emailVerifiedAt)
    throw new AppError(403, "EMAIL_NOT_VERIFIED", "Confirme d'abord ton adresse email. Le lien est dans tes messages.", "Confirm your email address first. The link is in your messages.");
};
/** Nom public : prénom et initiale. Jamais l'email ni le téléphone. */
export const publicName = (u: { firstName: string; lastName: string }) => `${u.firstName} ${u.lastName.charAt(0).toUpperCase()}.`;
export const inviteUrl = (token: string) => `${env().APP_URL}/t/${token}`;

export async function createTransaction(user: SessionUser, input: CreateTransactionInput) {
  needEmail(user);
  if (input.invitedEmail === user.email) throw conflict("Tu ne peux pas t'inviter toi-même.", "You cannot invite yourself.");
  const settings = await getSettings();
  // Le serveur recalcule tout : aucun total envoyé par le navigateur n'est utilisé
  const amounts = computeBreakdown({ priceXaf: input.priceXaf, deliveryFeeXaf: input.deliveryFeeXaf, commissionBps: settings.commissionBps, feePayer: input.feePayer });
  const token = randomToken(24);
  const t = await db.$transaction(async (tx) => {
    const photos = await assertOwnFiles(tx, input.photoIds, user.id, "PRODUCT_PHOTO");
    const product = await tx.product.create({ data: { sellerId: user.id, name: input.name, description: input.description, category: input.category } });
    for (const [position, id] of photos.entries()) await tx.storedFile.update({ where: { id }, data: { productId: product.id, position } });
    const row = await tx.transaction.create({
      data: {
        reference: reference("TD"), productId: product.id, sellerId: user.id, ...amounts, feePayer: input.feePayer,
        sellerCity: input.sellerCity, deliveryCity: input.deliveryCity, deliveryMethod: input.deliveryMethod,
        receiptConditions: input.receiptConditions, isDemo: isDemoMode(),
        events: { create: { toStatus: "AWAITING_BUYER", actorType: "USER", actorId: user.id } },
        invitations: { create: { token, invitedEmail: input.invitedEmail, expiresAt: new Date(Date.now() + settings.invitationHours * 36e5) } },
      },
    });
    await audit({ action: "transaction.created", actorId: user.id, targetType: "Transaction", targetId: row.id }, tx);
    return row;
  });
  if (input.invitedEmail) await sendInvitation(input.invitedEmail, input.name, token);
  return { id: t.id, reference: t.reference, inviteUrl: inviteUrl(token) };
}

async function sendInvitation(email: string, product: string, token: string) {
  const guest = await db.user.findUnique({ where: { email } });
  if (guest?.status === "ACTIVE" && guest.emailVerifiedAt) await notify(guest.id, "INVITATION_RECEIVED", product, `/t/${token}`);
  else await sendEmail({ to: email, userId: guest?.id, subject: "TrustDeal : tu as reçu une invitation", body: `Un vendeur te propose « ${product} » sur TrustDeal. Ouvre le lien pour voir le produit et les conditions.`, link: inviteUrl(token) });
}

const mine = (id: string): Prisma.TransactionWhereInput => ({ OR: [{ sellerId: id }, { buyerId: id }] });
const listSelect = {
  id: true, reference: true, status: true, priceXaf: true, totalPaidXaf: true, sellerNetXaf: true, sellerId: true, buyerId: true, createdAt: true,
  product: { select: { name: true, category: true, photos: { select: { id: true }, orderBy: { position: "asc" }, take: 1 } } },
  seller: { select: { firstName: true, lastName: true } },
  buyer: { select: { firstName: true, lastName: true } },
} satisfies Prisma.TransactionSelect;

export type ListFilter = "all" | "open" | "closed" | "sales" | "purchases";
export const PAGE = 20;

type Row = Prisma.TransactionGetPayload<{ select: typeof listSelect }>;
const toItem = (r: Row, userId: string) => ({
  id: r.id, reference: r.reference, status: r.status, priceXaf: r.priceXaf, createdAt: r.createdAt,
  product: r.product.name, category: r.product.category, photoId: r.product.photos[0]?.id ?? null,
  seller: publicName(r.seller), buyer: r.buyer && publicName(r.buyer), role: r.sellerId === userId ? ("SELLER" as const) : ("BUYER" as const),
});

export async function listTransactions(user: SessionUser, filter: ListFilter = "all", page = 1, take = PAGE) {
  const where: Prisma.TransactionWhereInput =
    filter === "sales" ? { sellerId: user.id } : filter === "purchases" ? { buyerId: user.id }
      : { ...mine(user.id), ...(filter === "open" ? { status: { in: [...IN_PROGRESS] } } : filter === "closed" ? { status: { in: [...CLOSED] } } : {}) };
  const [rows, total] = await Promise.all([
    db.transaction.findMany({ where, select: listSelect, orderBy: { createdAt: "desc" }, take, skip: (page - 1) * take }),
    db.transaction.count({ where }),
  ]);
  return {
    total, page, pages: Math.max(1, Math.ceil(total / take)),
    items: rows.map((r) => toItem(r, user.id)),
  };
}
export type TransactionListItem = Awaited<ReturnType<typeof listTransactions>>["items"][number];

export async function dashboard(user: SessionUser) {
  const where = mine(user.id);
  // Ventes qui attendent un geste de cette personne, la plus ancienne d'abord
  const todoWhere: Prisma.TransactionWhereInput = { OR: [{ sellerId: user.id, status: { in: ["AWAITING_BUYER", "SHIPMENT_AUTHORIZED"] } }, { buyerId: user.id, status: { in: ["AWAITING_PAYMENT", "SHIPPED"] } }] };
  const [all, open, completed, disputes, recent, held, todo] = await Promise.all([
    db.transaction.count({ where }),
    db.transaction.count({ where: { ...where, status: { in: [...IN_PROGRESS] } } }),
    db.transaction.count({ where: { ...where, status: "PAYOUT_CONFIRMED" } }),
    db.dispute.count({ where: { transaction: where, status: { in: ["OPEN", "UNDER_REVIEW", "INFO_REQUIRED"] } } }),
    listTransactions(user, "all", 1, 5),
    db.transaction.aggregate({ where: { ...where, status: { in: ["PAYMENT_CONFIRMED", "SHIPMENT_AUTHORIZED", "SHIPPED", "RECEIVED", "DISPUTED"] } }, _sum: { totalPaidXaf: true } }),
    db.transaction.findMany({ where: todoWhere, select: listSelect, orderBy: { updatedAt: "asc" }, take: 3 }),
  ]);
  return { todo: todo.map((r) => toItem(r, user.id)), all, open, completed, disputes, recent: recent.items, heldXaf: held._sum.totalPaidXaf ?? 0 };
}

export async function getTransaction(user: SessionUser, id: string) {
  if (!isUuid(id)) throw notFound();
  const t = await db.transaction.findFirst({
    where: { id, ...mine(user.id) },
    include: {
      product: { include: { photos: { select: { id: true }, orderBy: { position: "asc" } } } },
      seller: { select: { id: true, firstName: true, lastName: true } }, buyer: { select: { id: true, firstName: true, lastName: true } },
      events: { orderBy: { seq: "asc" } }, delivery: true, review: true,
      disputes: { orderBy: { createdAt: "desc" }, select: { id: true, reference: true, status: true, reason: true, outcome: true } },
      payments: { orderBy: { createdAt: "desc" }, select: { id: true, kind: true, status: true, amountXaf: true, method: true, providerRef: true, isSandbox: true, createdAt: true } },
      invitations: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!t) throw notFound();
  const role = t.sellerId === user.id ? ("SELLER" as const) : ("BUYER" as const);
  const other = role === "SELLER" ? t.buyer : t.seller;
  const inv = t.invitations[0];
  const { invitations: _i, seller, buyer, events, payments, ...rest } = t;
  return {
    ...rest, role,
    seller: publicName(seller), buyer: buyer && publicName(buyer),
    otherScore: other ? (await getTrustScore(other.id)).score : null,
    // L'acheteur ne voit pas le versement du vendeur, et inversement
    payments: payments.filter((p) => (role === "SELLER" ? p.kind !== "REFUND" : p.kind !== "PAYOUT")),
    events: events.map((e) => ({ id: e.id, toStatus: e.toStatus, fromStatus: e.fromStatus, note: e.note, createdAt: e.createdAt, by: e.actorType === "USER" ? (e.actorId === t.sellerId ? "SELLER" : "BUYER") : e.actorType })),
    invitation: role === "SELLER" && inv ? { url: inviteUrl(inv.token), status: inv.status === "ACTIVE" && inv.expiresAt < new Date() ? ("EXPIRED" as const) : inv.status, expiresAt: inv.expiresAt } : null,
  };
}
export type TransactionDetail = Awaited<ReturnType<typeof getTransaction>>;

/** Fiche publique du TrustDeal Link : uniquement ce qui aide l'acheteur à décider. */
export async function getInvitation(token: string, user: SessionUser | null) {
  if (!/^[\w-]{20,60}$/.test(token)) throw notFound();
  const inv = await db.transactionInvitation.findUnique({
    where: { token },
    include: { transaction: { include: { seller: true, product: { include: { photos: { select: { id: true }, orderBy: { position: "asc" } } } } } } },
  });
  if (!inv) throw notFound();
  const t = inv.transaction;
  const role = user?.id === t.sellerId ? "SELLER" : user && user.id === t.buyerId ? "BUYER" : null;
  const usable = inv.status === "ACTIVE" && inv.expiresAt > new Date() && t.status === "AWAITING_BUYER" && t.seller.status === "ACTIVE";
  if (!usable)
    return { state: inv.status === "ACCEPTED" ? ("ACCEPTED" as const) : inv.status === "REVOKED" ? ("REVOKED" as const) : ("EXPIRED" as const), role, transactionId: role ? t.id : null, deal: null };
  const trust = await getTrustScore(t.sellerId);
  return {
    state: "ACTIVE" as const, role, transactionId: role ? t.id : null,
    deal: {
      reference: t.reference, product: t.product.name, description: t.product.description, category: t.product.category,
      photoIds: t.product.photos.map((p) => p.id), priceXaf: t.priceXaf, deliveryFeeXaf: t.deliveryFeeXaf, commissionBps: t.commissionBps,
      commissionXaf: t.commissionXaf, commissionBuyerXaf: t.commissionBuyerXaf, totalPaidXaf: t.totalPaidXaf, feePayer: t.feePayer,
      sellerCity: t.sellerCity, deliveryCity: t.deliveryCity, deliveryMethod: t.deliveryMethod, receiptConditions: t.receiptConditions,
      expiresAt: inv.expiresAt, seller: { name: publicName(t.seller), since: t.seller.createdAt, score: trust.score, identityVerified: trust.factors.identity.verified, deals: trust.factors.deals.count },
    },
  };
}

export async function acceptInvitation(user: SessionUser, token: string) {
  needEmail(user);
  const inv = /^[\w-]{20,60}$/.test(token) ? await db.transactionInvitation.findUnique({ where: { token }, include: { transaction: { include: { product: true, seller: { select: { status: true } } } } } }) : null;
  if (!inv || inv.transaction.seller.status !== "ACTIVE") throw notFound();
  const t = inv.transaction;
  if (t.sellerId === user.id) throw conflict("Tu ne peux pas acheter ton propre produit.", "You cannot buy your own item.");
  if (inv.status === "ACCEPTED" && t.buyerId === user.id) return { id: t.id };
  await db.$transaction(async (tx) => {
    const { count } = await tx.transactionInvitation.updateMany({
      where: { id: inv.id, status: "ACTIVE", expiresAt: { gt: new Date() } }, data: { status: "ACCEPTED", acceptedAt: new Date() },
    });
    if (!count) throw new AppError(410, "INVITATION_UNAVAILABLE", "Cette invitation n'est plus valable. Demande un nouveau lien au vendeur.", "This invitation is no longer valid. Ask the seller for a new link.");
    await transition(tx, { id: t.id, from: "AWAITING_BUYER", to: "AWAITING_PAYMENT", by: "BUYER", actorId: user.id, data: { buyerId: user.id, buyerAcceptedTermsAt: new Date() } });
    await audit({ action: "invitation.accepted", actorId: user.id, targetType: "Transaction", targetId: t.id }, tx);
  });
  await notify(t.sellerId, "TRANSACTION_ACCEPTED", t.product.name, link(t.id));
  return { id: t.id };
}

async function sellerOwned(user: SessionUser, id: string) {
  const t = isUuid(id) ? await db.transaction.findFirst({ where: { id, sellerId: user.id }, include: { product: true } }) : null;
  if (!t) throw notFound();
  return t;
}

export async function renewInvitation(user: SessionUser, id: string) {
  const t = await sellerOwned(user, id);
  if (t.status !== "AWAITING_BUYER") throw conflict("Un acheteur a déjà rejoint cette transaction.", "A buyer has already joined this deal.");
  const { invitationHours } = await getSettings();
  const token = randomToken(24);
  await db.$transaction(async (tx) => {
    await tx.transactionInvitation.updateMany({ where: { transactionId: id, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: new Date() } });
    await tx.transactionInvitation.create({ data: { transactionId: id, token, expiresAt: new Date(Date.now() + invitationHours * 36e5) } });
    await audit({ action: "invitation.renewed", actorId: user.id, targetType: "Transaction", targetId: id }, tx);
  });
  return { inviteUrl: inviteUrl(token) };
}
export async function revokeInvitation(user: SessionUser, id: string) {
  await sellerOwned(user, id);
  const { count } = await db.transactionInvitation.updateMany({ where: { transactionId: id, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: new Date() } });
  if (!count) throw conflict("Il n'y a pas de lien actif à désactiver.", "There is no active link to disable.");
  await audit({ action: "invitation.revoked", actorId: user.id, targetType: "Transaction", targetId: id });
}

/** Vente vue par l'une des deux personnes. Pour toute autre personne, elle n'existe pas. */
export async function participant(user: SessionUser, id: string) {
  const t = isUuid(id) ? await db.transaction.findFirst({ where: { id, ...mine(user.id) }, include: { product: true } }) : null;
  if (!t) throw notFound();
  return { t, by: t.sellerId === user.id ? ("SELLER" as const) : ("BUYER" as const), other: t.sellerId === user.id ? t.buyerId : t.sellerId };
}

export async function cancelTransaction(user: SessionUser, id: string, reason: string) {
  const { t, by, other } = await participant(user, id);
  await db.$transaction(async (tx) => {
    await transition(tx, { id, from: t.status, to: "CANCELLED", by, actorId: user.id, data: { cancelledAt: new Date(), cancelReason: reason } });
    await tx.transactionInvitation.updateMany({ where: { transactionId: id, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: new Date() } });
    await audit({ action: "transaction.cancelled", actorId: user.id, targetType: "Transaction", targetId: id }, tx);
  });
  await notify(other, "TRANSACTION_CANCELLED", t.product.name, link(id));
}

export async function declareShipment(user: SessionUser, id: string, input: { carrier: string; trackingNumber?: string; note?: string }) {
  const { t, by } = await participant(user, id);
  await db.$transaction(async (tx) => {
    await transition(tx, { id, from: t.status, to: "SHIPPED", by, actorId: user.id });
    const data = { method: t.deliveryMethod, carrier: input.carrier, trackingNumber: input.trackingNumber || null, note: input.note || null, fromCity: t.sellerCity, toCity: t.deliveryCity, shippedAt: new Date() };
    await tx.delivery.upsert({ where: { transactionId: id }, create: { transactionId: id, ...data }, update: data });
    await audit({ action: "delivery.shipped", actorId: user.id, targetType: "Transaction", targetId: id }, tx);
  });
  await notify(t.buyerId, "SHIPMENT_DECLARED", t.product.name, `${link(id)}/livraison`);
}

/** Refusé si un litige est ouvert : DISPUTED → RECEIVED n'existe pas dans les transitions. */
export async function confirmReceipt(user: SessionUser, id: string) {
  const { t, by } = await participant(user, id);
  if (t.status === "DISPUTED") throw conflict("Un litige est en cours : la réception ne peut pas être confirmée avant la décision.", "A dispute is open: receipt cannot be confirmed before the decision.", "DISPUTE_OPEN");
  await db.$transaction(async (tx) => {
    await transition(tx, { id, from: t.status, to: "RECEIVED", by, actorId: user.id });
    await tx.delivery.update({ where: { transactionId: id }, data: { receivedAt: new Date() } });
    await audit({ action: "delivery.received", actorId: user.id, targetType: "Transaction", targetId: id }, tx);
  });
  await notify(t.sellerId, "RECEIPT_CONFIRMED", t.product.name, link(id));
  // Un échec ici ne perd rien : le statut reste « reçu » et la tâche planifiée redemandera le versement
  await requestOutflow(id, "PAYOUT").catch((e) => console.error("[versement]", (e as Error).message));
}

export async function reviewSeller(user: SessionUser, id: string, rating: number, comment?: string) {
  const { t, by } = await participant(user, id);
  if (by !== "BUYER" || t.status !== "PAYOUT_CONFIRMED") throw conflict("Tu pourras noter le vendeur quand la transaction sera terminée.", "You can rate the seller once the deal is complete.");
  if (await db.review.findUnique({ where: { transactionId: id } })) throw conflict("Tu as déjà noté ce vendeur pour cette transaction.", "You already rated this seller for this deal.");
  await db.review.create({ data: { transactionId: id, authorId: user.id, targetId: t.sellerId, rating, comment: comment || null } });
  await refreshTrustScore(t.sellerId);
}

export async function revenues(user: SessionUser) {
  const [paid, held, rows] = await Promise.all([
    db.payment.aggregate({ where: { kind: "PAYOUT", status: "CONFIRMED", transaction: { sellerId: user.id } }, _sum: { amountXaf: true } }),
    db.transaction.aggregate({ where: { sellerId: user.id, status: { in: ["SHIPMENT_AUTHORIZED", "SHIPPED", "RECEIVED", "DISPUTED"] } }, _sum: { sellerNetXaf: true } }),
    db.payment.findMany({
      where: { kind: "PAYOUT", transaction: { sellerId: user.id } }, orderBy: { createdAt: "desc" }, take: 50,
      select: { id: true, amountXaf: true, status: true, createdAt: true, transaction: { select: { id: true, reference: true, product: { select: { name: true } } } } },
    }),
  ]);
  return { paidXaf: paid._sum.amountXaf ?? 0, heldXaf: held._sum.sellerNetXaf ?? 0, rows };
}
