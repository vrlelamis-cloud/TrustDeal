import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import * as file from "@/app/api/v1/files/[id]/route";
import * as files from "@/app/api/v1/files/route";
import * as accept from "@/app/api/v1/invitations/[token]/accept/route";
import * as invitation from "@/app/api/v1/invitations/[token]/route";
import * as payment from "@/app/api/v1/payments/[id]/route";
import * as sandbox from "@/app/api/v1/sandbox/payments/[id]/route";
import * as cancel from "@/app/api/v1/transactions/[id]/cancel/route";
import * as renew from "@/app/api/v1/transactions/[id]/invitation/route";
import * as receive from "@/app/api/v1/transactions/[id]/receive/route";
import * as review from "@/app/api/v1/transactions/[id]/review/route";
import * as one from "@/app/api/v1/transactions/[id]/route";
import * as ship from "@/app/api/v1/transactions/[id]/ship/route";
import * as transactions from "@/app/api/v1/transactions/route";
import * as webhook from "@/app/api/v1/webhooks/payments/[provider]/route";
import { db } from "@/lib/db";
import { signSandbox } from "@/server/payments/sandbox";
import { maintenance } from "@/server/services/misc";
import { accepted, call, completed, created, deal, makeUser, paid, shipped, startPay, statusOf, upload } from "./helpers";

const send = (ref: string, id = `evt_${randomUUID()}`, tamper?: string) => {
  const raw = JSON.stringify({ id, ref, type: "collection.success" });
  const ts = String(Math.floor(Date.now() / 1000));
  return call(webhook.POST, { params: { provider: "sandbox" }, raw: tamper ?? raw, headers: { origin: "", "x-sandbox-timestamp": ts, "x-sandbox-signature": signSandbox(raw, ts) } });
};
const refOf = async (id: string) => (await db.payment.findUniqueOrThrow({ where: { id } })).providerRef!;

describe("création", () => {
  it("recalcule les montants côté serveur et ignore ceux du client", async () => {
    const t = await created({ totalPaidXaf: 1, sellerNetXaf: 999_999, commissionXaf: 0 });
    expect(await db.transaction.findUniqueOrThrow({ where: { id: t.id } })).toMatchObject({ priceXaf: 50_000, commissionXaf: 1_500, totalPaidXaf: 51_500, sellerNetXaf: 50_000, status: "AWAITING_BUYER", isDemo: true });
    expect(t.token.length).toBeGreaterThanOrEqual(32);
  });
  it.each([0, -1, 99.5, 10_000_001, "50000", null])("refuse le montant %s", async (priceXaf) => {
    expect((await call(transactions.POST, { as: await makeUser(), body: deal({ priceXaf }) })).status).toBe(422);
  });
  it("exige une connexion", async () => expect((await call(transactions.POST, { body: deal() })).status).toBe(401));
  it("photos : réencodées, privées, jamais celles d'un autre", async () => {
    const seller = await makeUser(), thief = await makeUser();
    const id = await upload(seller, "PRODUCT_PHOTO");
    expect((await call(transactions.POST, { as: thief, body: deal({ photoIds: [id] }) })).status).toBe(422);
    const r = await call(transactions.POST, { as: seller, body: deal({ photoIds: [id] }) });
    const token = r.data.inviteUrl.split("/t/")[1];
    expect((await call(file.GET, { params: { id } })).status).toBe(404);
    expect((await call(file.GET, { as: thief, params: { id } })).status).toBe(404);
    const pub = await call(file.GET, { params: { id }, query: `?t=${token}` });
    expect([pub.status, pub.headers.get("content-type")]).toEqual([200, "image/webp"]);
    expect((await call(files.POST, { as: seller, raw: "<svg onload=alert(1)>", query: "?purpose=PRODUCT_PHOTO" })).status).toBe(415);
  });
});

describe("TrustDeal Link", () => {
  it("la fiche publique ne contient aucune donnée privée", async () => {
    const t = await created();
    const r = await call(invitation.GET, { params: { token: t.token } });
    expect(r.data.deal).toMatchObject({ product: "Téléphone de test", totalPaidXaf: 51_500, seller: { name: "Awa F." } });
    const s = JSON.stringify(r.data);
    for (const secret of [t.seller.email, t.seller.id, t.id, "Fictive", "sellerNetXaf"]) expect(s).not.toContain(secret);
  });
  it("acceptation explicite obligatoire, une seule fois, pas par le vendeur", async () => {
    const t = await created();
    const go = (as: typeof t.buyer, acceptTerms = true) => call(accept.POST, { as, params: { token: t.token }, body: { acceptTerms } });
    expect((await go(t.buyer, false)).status).toBe(422);
    expect((await go(t.seller)).status).toBe(409);
    expect((await go(t.buyer)).status).toBe(200);
    expect((await go(await makeUser())).status).toBe(410);
    expect(await statusOf(t.id)).toBe("AWAITING_PAYMENT");
  });
  it("deux acheteurs simultanés : un seul gagne", async () => {
    const t = await created();
    const other = await makeUser();
    const r = await Promise.all([t.buyer, other].map((as) => call(accept.POST, { as, params: { token: t.token }, body: { acceptTerms: true } })));
    expect(r.map((x) => x.status).sort()[0]).toBe(200);
    expect(r.filter((x) => x.status === 200)).toHaveLength(1);
  });
  it("invitation expirée : fiche masquée et acceptation refusée", async () => {
    const t = await created();
    await db.transactionInvitation.updateMany({ where: { token: t.token }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await call(invitation.GET, { params: { token: t.token } })).data).toMatchObject({ state: "EXPIRED", deal: null });
    expect((await call(accept.POST, { as: t.buyer, params: { token: t.token }, body: { acceptTerms: true } })).status).toBe(410);
  });
  it("révocation et nouveau lien : l'ancien ne marche plus", async () => {
    const t = await created();
    const r = await call(renew.POST, { as: t.seller, params: { id: t.id }, body: {} });
    const fresh = r.data.inviteUrl.split("/t/")[1];
    expect((await call(accept.POST, { as: t.buyer, params: { token: t.token }, body: { acceptTerms: true } })).status).toBe(410);
    expect((await call(accept.POST, { as: t.buyer, params: { token: fresh }, body: { acceptTerms: true } })).status).toBe(200);
    expect((await call(renew.POST, { as: t.buyer, params: { id: t.id }, body: {} })).status).toBe(404);
  });
  it("jeton inventé", async () => expect((await call(invitation.GET, { params: { token: "x".repeat(32) } })).status).toBe(404));
});

describe("paiement simulé", () => {
  it("ne se confirme qu'après vérification auprès du prestataire", async () => {
    const t = await accepted();
    const p = await startPay(t);
    expect(p.data).toMatchObject({ status: "PROCESSING", amountXaf: 51_500, isSandbox: true });
    expect(await statusOf(t.id)).toBe("PAYMENT_PROCESSING");
    // Le navigateur interroge le statut autant qu'il veut : rien ne change
    expect((await call(payment.GET, { as: t.buyer, params: { id: p.data.id } })).data.status).toBe("PROCESSING");
    // Webhook « succès » bien signé alors que le prestataire dit « en cours » : toujours pas confirmé
    expect((await send(await refOf(p.data.id))).status).toBe(200);
    expect(await statusOf(t.id)).toBe("PAYMENT_PROCESSING");
    await call(sandbox.POST, { as: t.buyer, params: { id: p.data.id }, body: { outcome: "success" } });
    expect(await statusOf(t.id)).toBe("SHIPMENT_AUTHORIZED");
    const events = await db.transactionEvent.findMany({ where: { transactionId: t.id }, orderBy: { seq: "asc" } });
    expect(events.map((e) => e.toStatus)).toEqual(["AWAITING_BUYER", "AWAITING_PAYMENT", "PAYMENT_PROCESSING", "PAYMENT_CONFIRMED", "SHIPMENT_AUTHORIZED"]);
    expect(events[3].actorType).toBe("PROVIDER");
  });
  it("double clic : un seul paiement, même avec des clés différentes", async () => {
    const t = await accepted();
    const r = await Promise.all(Array.from({ length: 6 }, () => startPay(t)));
    expect(r.every((x) => x.status === 200)).toBe(true);
    expect(new Set(r.map((x) => x.data.id)).size).toBe(1);
    expect(await db.payment.count({ where: { transactionId: t.id } })).toBe(1);
    expect(await db.sandboxOperation.count({ where: { idempotencyKey: { startsWith: t.buyer.id } } })).toBe(1);
  });
  it("payer après confirmation ne débite pas une seconde fois", async () => {
    const t = await paid();
    expect((await startPay(t)).data).toMatchObject({ id: t.paymentId, status: "CONFIRMED" });
    expect(await db.payment.count({ where: { transactionId: t.id } })).toBe(1);
  });
  it("webhooks dupliqués, y compris simultanés : un seul effet", async () => {
    const t = await accepted();
    const p = await startPay(t);
    const ref = await refOf(p.data.id);
    await db.sandboxOperation.update({ where: { ref }, data: { status: "CONFIRMED" } });
    const id = `evt_${randomUUID()}`;
    const r = await Promise.all([send(ref, id), send(ref, id), send(ref, id), send(ref)]);
    expect(r.every((x) => x.status === 200)).toBe(true);
    expect((await send(ref, id)).data).toEqual({ duplicate: true });
    expect(await db.transactionEvent.count({ where: { transactionId: t.id, toStatus: "PAYMENT_CONFIRMED" } })).toBe(1);
    expect(await db.notification.count({ where: { userId: t.seller.id, type: "PAYMENT_CONFIRMED" } })).toBe(1);
    expect(await db.paymentEvent.count({ where: { providerEventId: id } })).toBe(1);
  });
  it("webhook falsifié ou ancien refusé", async () => {
    const t = await accepted();
    const ref = await refOf((await startPay(t)).data.id);
    expect((await send(ref, undefined, JSON.stringify({ id: "x", ref, type: "collection.success", extra: 1 }))).status).toBe(401);
    const ts = String(Math.floor(Date.now() / 1000) - 3600), raw = JSON.stringify({ id: "vieux", ref, type: "x" });
    expect((await call(webhook.POST, { params: { provider: "sandbox" }, raw, headers: { "x-sandbox-timestamp": ts, "x-sandbox-signature": signSandbox(raw, ts) } })).status).toBe(401);
    expect((await call(webhook.POST, { params: { provider: "inconnu" }, raw })).status).toBe(404);
  });
  it("montant différent chez le prestataire : jamais confirmé, alerte au journal", async () => {
    const t = await accepted();
    const p = await startPay(t);
    const ref = await refOf(p.data.id);
    await db.sandboxOperation.update({ where: { ref }, data: { status: "CONFIRMED", amountXaf: 100 } });
    await send(ref);
    expect(await statusOf(t.id)).toBe("PAYMENT_PROCESSING");
    expect(await db.auditLog.count({ where: { action: "payment.amount_mismatch", targetId: p.data.id } })).toBe(1);
  });
  it("échec : l'acheteur peut réessayer", async () => {
    const t = await accepted();
    const p = await startPay(t);
    await call(sandbox.POST, { as: t.buyer, params: { id: p.data.id }, body: { outcome: "failure" } });
    expect(await statusOf(t.id)).toBe("AWAITING_PAYMENT");
    const again = await startPay(t);
    expect(again.data.id).not.toBe(p.data.id);
  });
  it("webhook perdu : le rapprochement confirme quand même", async () => {
    const t = await accepted();
    const p = await startPay(t);
    await db.sandboxOperation.update({ where: { ref: await refOf(p.data.id) }, data: { status: "CONFIRMED" } });
    await db.payment.update({ where: { id: p.data.id }, data: { createdAt: new Date(Date.now() - 10 * 60_000) } });
    await maintenance();
    expect(await statusOf(t.id)).toBe("SHIPMENT_AUTHORIZED");
  });
  it("sans clé d'idempotence : refusé", async () => {
    const t = await accepted();
    expect((await startPay(t, "court")).status).toBe(400);
  });
});

describe("autorisations", () => {
  it("un tiers ne voit ni ne modifie rien", async () => {
    const t = await paid();
    const x = await makeUser();
    const params = { id: t.id };
    expect((await call(one.GET, { as: x, params })).status).toBe(404);
    expect((await call(cancel.POST, { as: x, params, body: { reason: "Intrusion" } })).status).toBe(404);
    expect((await call(ship.POST, { as: x, params, body: { carrier: "Pirate" } })).status).toBe(404);
    expect((await call(receive.POST, { as: x, params, body: { confirmConform: true } })).status).toBe(404);
    expect((await call(payment.GET, { as: x, params: { id: t.paymentId } })).status).toBe(404);
    expect((await startPay(t, undefined, x)).status).toBe(404);
    expect((await call(one.GET, { as: x, params: { id: "1 OR 1=1" } })).status).toBe(404);
  });
  it("le vendeur ne peut ni payer, ni confirmer le paiement, ni confirmer la réception", async () => {
    const t = await accepted();
    expect((await startPay(t, undefined, t.seller)).status).toBe(404);
    const p = await startPay(t);
    expect((await call(sandbox.POST, { as: t.seller, params: { id: p.data.id }, body: { outcome: "success" } })).status).toBe(404);
    const s = await shipped();
    expect((await call(receive.POST, { as: s.seller, params: { id: s.id }, body: { confirmConform: true } })).status).toBe(409);
  });
  it("l'acheteur ne peut pas déclarer l'expédition", async () => {
    const t = await paid();
    expect((await call(ship.POST, { as: t.buyer, params: { id: t.id }, body: { carrier: "Moi" } })).status).toBe(409);
  });
  it("l'acheteur ne voit pas le versement du vendeur", async () => {
    const t = await completed();
    const kinds = async (as: typeof t.buyer) => (await call(one.GET, { as, params: { id: t.id } })).data.payments.map((p: { kind: string }) => p.kind).sort();
    expect(await kinds(t.buyer)).toEqual(["COLLECTION"]);
    expect(await kinds(t.seller)).toEqual(["COLLECTION", "PAYOUT"]);
  });
});

describe("livraison et clôture", () => {
  it("expédition interdite avant paiement", async () => {
    const t = await accepted();
    expect((await call(ship.POST, { as: t.seller, params: { id: t.id }, body: { carrier: "Agence" } })).status).toBe(409);
  });
  it("réception → versement du net au vendeur → transaction close", async () => {
    const t = await completed({ feePayer: "SELLER" });
    expect(await statusOf(t.id)).toBe("PAYOUT_CONFIRMED");
    const out = await db.payment.findMany({ where: { transactionId: t.id, kind: "PAYOUT" } });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ amountXaf: 48_500, status: "CONFIRMED", isSandbox: true });
    expect((await db.delivery.findUniqueOrThrow({ where: { transactionId: t.id } })).receivedAt).not.toBeNull();
  });
  it("double confirmation simultanée : un seul versement", async () => {
    const t = await shipped();
    const r = await Promise.all([1, 2, 3].map(() => call(receive.POST, { as: t.buyer, params: { id: t.id }, body: { confirmConform: true } })));
    expect(r.filter((x) => x.status === 200)).toHaveLength(1);
    expect(await db.payment.count({ where: { transactionId: t.id, kind: "PAYOUT" } })).toBe(1);
  });
  it("transaction close : plus aucune action", async () => {
    const t = await completed();
    const params = { id: t.id };
    expect((await call(cancel.POST, { as: t.buyer, params, body: { reason: "Trop tard" } })).status).toBe(409);
    expect((await call(ship.POST, { as: t.seller, params, body: { carrier: "Encore" } })).status).toBe(409);
  });
  it("annulation possible avant paiement, impossible après", async () => {
    const a = await accepted();
    expect((await call(cancel.POST, { as: a.buyer, params: { id: a.id }, body: { reason: "Changement d'avis" } })).status).toBe(200);
    const b = await paid();
    expect((await call(cancel.POST, { as: b.seller, params: { id: b.id }, body: { reason: "Je garde tout" } })).status).toBe(409);
  });
  it("avis : seul l'acheteur, une fois, après la fin", async () => {
    const t = await shipped();
    const go = (as: typeof t.buyer, id = t.id) => call(review.POST, { as, params: { id }, body: { rating: 5, comment: "Parfait" } });
    expect((await go(t.buyer)).status).toBe(409);
    await call(receive.POST, { as: t.buyer, params: { id: t.id }, body: { confirmConform: true } });
    expect((await go(t.seller)).status).toBe(409);
    expect((await go(t.buyer)).status).toBe(200);
    expect((await go(t.buyer)).status).toBe(409);
  });
});
