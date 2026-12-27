import type { PaymentKind, PaymentMethod } from "@/generated/prisma/enums";
import { db, isUniqueViolation } from "@/lib/db";
import { AppError, conflict, notFound } from "@/lib/errors";
import { raise, watch } from "../alerts";
import { audit } from "../audit";
import { notify } from "../notify";
import { getProvider } from "../payments";
import type { Operation } from "../payments/provider";
import { settleSandbox } from "../payments/sandbox";
import type { SessionUser } from "../session";
import { transition } from "./transitions";
import { refreshTrustScore } from "./trustscore";

const maskPhone = (p: string) => `${p.slice(4, 5)}•• •• •• ${p.slice(-2)}`;
export const link = (id: string) => `/transactions/${id}`;

/** L'acheteur lance le paiement. Idempotent : même clé ou paiement déjà en cours → même paiement. */
export async function startPayment(user: SessionUser, transactionId: string, input: { method: PaymentMethod; phone: string }, idempotencyKey: string) {
  if (!/^[\w-]{16,80}$/.test(idempotencyKey))
    throw new AppError(400, "IDEMPOTENCY_KEY", "Clé d'idempotence manquante.", "Missing idempotency key.");
  const t = await db.transaction.findFirst({ where: { id: transactionId, buyerId: user.id } });
  if (!t) throw notFound();
  if (!t.buyerAcceptedTermsAt) throw conflict("Accepte d'abord les conditions de la transaction.", "Accept the deal's terms first.");

  const live = () => db.payment.findFirst({ where: { transactionId, kind: "COLLECTION", status: { not: "FAILED" } } });
  const key = `${user.id}:${idempotencyKey}`;
  let payment = (await db.payment.findUnique({ where: { idempotencyKey: key } })) ?? (await live());
  if (payment && payment.transactionId !== transactionId) throw conflict("Cette demande de paiement a déjà servi.", "This payment request was already used.");
  if (payment && payment.status !== "CREATED") return payment;

  const provider = getProvider();
  if (!payment) {
    try {
      payment = await db.$transaction(async (tx) => {
        await transition(tx, { id: t.id, from: t.status, to: "PAYMENT_PROCESSING", by: "BUYER", actorId: user.id });
        const p = await tx.payment.create({
          data: {
            transactionId, kind: "COLLECTION", provider: provider.name, isSandbox: provider.isSandbox, method: input.method,
            amountXaf: t.totalPaidXaf, payerPhoneMasked: maskPhone(input.phone), idempotencyKey: key,
          },
        });
        await audit({ action: "payment.started", actorId: user.id, targetType: "Payment", targetId: p.id, metadata: { amountXaf: p.amountXaf } }, tx);
        return p;
      });
    } catch (e) {
      // Double clic simultané : on renvoie le paiement gagnant au lieu d'en créer un second
      const winner = await live();
      if (winner && (isUniqueViolation(e) || (e instanceof AppError && e.code === "INVALID_TRANSITION"))) payment = winner;
      else throw e;
    }
  }
  await submit(payment.id, { method: input.method, phone: input.phone });
  return db.payment.findUniqueOrThrow({ where: { id: payment.id } });
}

/** Transmet l'ordre au prestataire puis enregistre sa référence. Peut être rejoué sans risque. */
async function submit(paymentId: string, extra: { method?: PaymentMethod; phone?: string } = {}) {
  const p = await db.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { transaction: true } });
  if (p.providerRef) return syncPayment(p.id);
  let op: Operation;
  try {
    op = await getProvider(p.provider).initiate({
      kind: p.kind, idempotencyKey: p.idempotencyKey, amountXaf: p.amountXaf, reference: p.transaction.reference, ...extra,
    });
  } catch (e) {
    // Issue inconnue : on garde l'état, le rapprochement tranchera auprès du prestataire
    console.error("[paiement] prestataire injoignable", (e as Error).message);
    return;
  }
  await db.payment.updateMany({ where: { id: p.id, status: "CREATED" }, data: { providerRef: op.providerRef, status: "PROCESSING" } });
  if (op.status !== "PROCESSING") await syncPayment(p.id);
}

/**
 * Seul endroit qui confirme un paiement. L'état vient TOUJOURS du prestataire, interrogé par le serveur.
 */
export async function syncPayment(paymentId: string) {
  const p = await db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  if (!p.providerRef || p.status === "CONFIRMED" || p.status === "FAILED") return;
  const op = await getProvider(p.provider).getOperation(p.providerRef);
  if (op.status === "PROCESSING") return;

  if (op.status === "CONFIRMED" && (op.amountXaf !== p.amountXaf || op.currency !== p.currency)) {
    await audit({ action: "payment.amount_mismatch", actorType: "PROVIDER", targetType: "Payment", targetId: p.id, metadata: { attendu: p.amountXaf, recu: op.amountXaf, devise: op.currency } });
    console.error("[paiement] montant différent de celui attendu", p.id);
    await raise("payment_mismatch", { attendu: p.amountXaf, recu: op.amountXaf });
    return;
  }

  const ok = op.status === "CONFIRMED";
  const applied = await db.$transaction(async (tx) => {
    const { count } = await tx.payment.updateMany({
      where: { id: p.id, status: { in: ["CREATED", "PROCESSING"] } },
      data: ok ? { status: "CONFIRMED", confirmedAt: new Date() } : { status: "FAILED", failureReason: op.failureReason ?? "Refusé par le prestataire" },
    });
    if (count === 0) return false; // déjà traité par un autre webhook ou une autre requête
    const t = await tx.transaction.findUniqueOrThrow({ where: { id: p.transactionId } });
    if (p.kind === "COLLECTION") {
      if (ok) {
        await transition(tx, { id: t.id, from: t.status, to: "PAYMENT_CONFIRMED", by: "PROVIDER" });
        await transition(tx, { id: t.id, from: "PAYMENT_CONFIRMED", to: "SHIPMENT_AUTHORIZED", by: "SYSTEM" });
      } else await transition(tx, { id: t.id, from: t.status, to: "AWAITING_PAYMENT", by: "PROVIDER", note: "Paiement non abouti" });
    } else if (ok) {
      await transition(tx, { id: t.id, from: t.status, to: p.kind === "PAYOUT" ? "PAYOUT_CONFIRMED" : "REFUNDED", by: "PROVIDER" });
      await tx.dispute.updateMany({ where: { transactionId: t.id, status: "RESOLVED" }, data: { status: "CLOSED", closedAt: new Date() } });
    }
    await audit({ action: `payment.${p.kind.toLowerCase()}_${ok ? "confirmed" : "failed"}`, actorType: "PROVIDER", targetType: "Payment", targetId: p.id }, tx);
    return true;
  });
  if (!applied) return;

  const t = await db.transaction.findUniqueOrThrow({ where: { id: p.transactionId }, include: { product: true } });
  const parties = [t.sellerId, t.buyerId];
  if (p.kind === "COLLECTION") {
    if (ok) for (const u of parties) await notify(u, "PAYMENT_CONFIRMED", t.product.name, link(t.id));
    else await notify(t.buyerId, "PAYMENT_FAILED", t.product.name, link(t.id));
  } else if (ok) {
    for (const u of parties) await notify(u, p.kind === "PAYOUT" ? "TRANSACTION_COMPLETED" : "REFUND_CONFIRMED", t.product.name, link(t.id));
    for (const u of parties) if (u) await refreshTrustScore(u);
  }
}

/** Demande au prestataire de verser au vendeur ou de rembourser l'acheteur. Une seule sortie possible (index unique). */
export async function requestOutflow(transactionId: string, kind: Exclude<PaymentKind, "COLLECTION">) {
  const t = await db.transaction.findUniqueOrThrow({
    where: { id: transactionId },
    include: { payments: true, disputes: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const collected = t.payments.find((p) => p.kind === "COLLECTION" && p.status === "CONFIRMED");
  if (!collected) throw conflict("Aucun paiement confirmé pour cette transaction.", "No confirmed payment for this deal.");
  // L'argent ne sort que si la réception est confirmée ou si une décision de litige le prévoit
  const outcome = t.disputes[0]?.status === "RESOLVED" ? t.disputes[0].outcome : null;
  const allowed = kind === "PAYOUT"
    ? t.status === "RECEIVED" || (t.status === "DISPUTED" && outcome === "RELEASE_SELLER")
    : t.status === "DISPUTED" && outcome === "REFUND_BUYER";
  if (!allowed) throw conflict("Le versement n'est pas possible à cette étape.", "Payout is not possible at this stage.");

  const existing = t.payments.find((p) => p.kind !== "COLLECTION" && p.status !== "FAILED");
  let id = existing?.id;
  if (!id) {
    const provider = getProvider(collected.provider);
    const attempt = t.payments.filter((p) => p.kind === kind).length + 1;
    try {
      id = (await db.payment.create({
        data: {
          transactionId, kind, provider: provider.name, isSandbox: provider.isSandbox, method: collected.method,
          amountXaf: kind === "PAYOUT" ? t.sellerNetXaf : collected.amountXaf,
          idempotencyKey: `${kind.toLowerCase()}:${t.id}:${attempt}`,
        },
      })).id;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      id = (await db.payment.findFirstOrThrow({ where: { transactionId, kind: { not: "COLLECTION" }, status: { not: "FAILED" } } })).id;
    }
  }
  await submit(id);
  return db.payment.findUniqueOrThrow({ where: { id } });
}

/** Webhook : signature vérifiée, doublon ignoré, puis état redemandé au prestataire. */
export async function handleWebhook(providerName: string, raw: string, headers: Headers) {
  let provider;
  try { provider = getProvider(providerName); } catch { throw notFound(); }
  let ev;
  try { ev = provider.verifyWebhook(raw, headers); } catch (e) { await watch("webhook_forged", 3, 600, provider.name); throw e; }
  const p = await db.payment.findUnique({ where: { provider_providerRef: { provider: provider.name, providerRef: ev.providerRef } } });
  if (!p) throw notFound();
  const seen = await db.paymentEvent.findUnique({ where: { provider_providerEventId: { provider: provider.name, providerEventId: ev.eventId } } });
  if (seen) return { duplicate: true };
  // On applique d'abord : si cela échoue, l'événement n'est pas marqué comme vu et le prestataire pourra le renvoyer
  await syncPayment(p.id);
  const { status } = await db.payment.findUniqueOrThrow({ where: { id: p.id } });
  try {
    await db.paymentEvent.create({ data: { paymentId: p.id, provider: provider.name, providerEventId: ev.eventId, type: ev.type, verifiedStatus: status } });
  } catch (e) {
    if (isUniqueViolation(e)) return { duplicate: true };
    throw e;
  }
  return { duplicate: false };
}

export async function getPayment(user: SessionUser, id: string) {
  const p = await db.payment.findFirst({ where: { id, transaction: { OR: [{ buyerId: user.id }, { sellerId: user.id }] } } });
  if (!p) throw notFound();
  if (p.status === "PROCESSING" || p.status === "CREATED") {
    try { await syncPayment(id); } catch (e) { console.error("[paiement] vérification impossible", (e as Error).message); }
  }
  return db.payment.findUniqueOrThrow({
    where: { id },
    select: { id: true, transactionId: true, kind: true, status: true, amountXaf: true, method: true, isSandbox: true, failureReason: true, providerRef: true, confirmedAt: true, createdAt: true },
  });
}

/** Mode démo : le testeur (acheteur) choisit l'issue, puis le webhook signé suit le vrai circuit. */
export async function simulate(user: SessionUser, paymentId: string, outcome: "success" | "failure") {
  const p = await db.payment.findFirst({ where: { id: paymentId, kind: "COLLECTION", isSandbox: true, transaction: { buyerId: user.id } } });
  if (!p?.providerRef || !getProvider().isSandbox) throw notFound();
  const { raw, headers } = await settleSandbox(p.providerRef, outcome);
  await handleWebhook("sandbox", raw, headers);
  return getPayment(user, paymentId);
}

/** Tâche planifiée : règle les paiements restés en suspens (webhook perdu, coupure réseau). */
export async function reconcilePayments() {
  const old = new Date(Date.now() - 2 * 60_000);
  const list = await db.payment.findMany({ where: { status: { in: ["CREATED", "PROCESSING"] }, createdAt: { lt: old } }, take: 100, orderBy: { updatedAt: "asc" } });
  for (const p of list) {
    try {
      if (p.providerRef) { await syncPayment(p.id); continue; }
      const op = await getProvider(p.provider).findByIdempotencyKey(p.idempotencyKey);
      if (op) {
        await db.payment.updateMany({ where: { id: p.id, providerRef: null }, data: { providerRef: op.providerRef, status: "PROCESSING" } });
        await syncPayment(p.id);
      } else if (p.kind !== "COLLECTION") await submit(p.id);
      else if (p.createdAt < new Date(Date.now() - 30 * 60_000)) {
        // Le prestataire n'a jamais reçu l'ordre : on libère la transaction
        await db.$transaction(async (tx) => {
          const { count } = await tx.payment.updateMany({ where: { id: p.id, status: "CREATED" }, data: { status: "FAILED", failureReason: "Jamais reçu par le prestataire" } });
          if (count) await transition(tx, { id: p.transactionId, from: "PAYMENT_PROCESSING", to: "AWAITING_PAYMENT", by: "PROVIDER", note: "Paiement non abouti" });
        });
      }
    } catch (e) { console.error("[rapprochement]", p.id, (e as Error).message); }
  }
  // Réceptions confirmées dont le versement n'a pas pu être demandé
  const due = await db.transaction.findMany({
    where: { status: "RECEIVED", updatedAt: { lt: old }, payments: { none: { kind: "PAYOUT" } } }, take: 50, select: { id: true },
  });
  for (const t of due) await requestOutflow(t.id, "PAYOUT").catch((e) => console.error("[rapprochement]", t.id, e.message));
  return { checked: list.length, payoutsRequested: due.length };
}
