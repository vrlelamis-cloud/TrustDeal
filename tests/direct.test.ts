import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Version officielle : réglée avant tout import, car la configuration n'est lue qu'une fois
vi.hoisted(() => Object.assign(process.env, { PAYMENT_PROVIDER: "direct", EMAIL_PROVIDER: "smtp", SMTP_URL: "smtp://localhost", SMS_PROVIDER: "none", CONTACT_EMAIL: "Equipe@exemple.test", PUBLISHER: "Test" }));
const sent = vi.hoisted(() => [] as { to: string; subject: string; text: string }[]);
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail: async (m: (typeof sent)[number]) => { sent.push(m); } }) } }));

import * as accept from "@/app/api/v1/invitations/[token]/accept/route";
import * as invitation from "@/app/api/v1/invitations/[token]/route";
import * as identity from "@/app/api/v1/me/identity/route";
import * as sandbox from "@/app/api/v1/sandbox/payments/[id]/route";
import * as webhook from "@/app/api/v1/webhooks/payments/[provider]/route";
import * as answer from "@/app/api/v1/transactions/[id]/answer-payment/route";
import * as cancel from "@/app/api/v1/transactions/[id]/cancel/route";
import * as declare from "@/app/api/v1/transactions/[id]/declare-payment/route";
import * as dispute from "@/app/api/v1/transactions/[id]/disputes/route";
import * as pay from "@/app/api/v1/transactions/[id]/pay/route";
import * as receive from "@/app/api/v1/transactions/[id]/receive/route";
import * as review from "@/app/api/v1/transactions/[id]/review/route";
import * as detail from "@/app/api/v1/transactions/[id]/route";
import * as ship from "@/app/api/v1/transactions/[id]/ship/route";
import * as transactions from "@/app/api/v1/transactions/route";
import * as resolve from "@/app/api/v1/admin/disputes/[id]/resolve/route";
import * as register from "@/app/api/v1/auth/register/route";
import * as verify from "@/app/api/v1/auth/verify-email/route";
import { db } from "@/lib/db";
import { closeSilent } from "@/server/services/transactions";
import { refreshTrustScore } from "@/server/services/trustscore";
import { accepted, call, created, deal, makeAdmin, makeUser, PASSWORD, startPay, statusOf, type Actor } from "./helpers";

const HAND = { deliveryMethod: "HAND_DELIVERY" }, EARLY = { payTiming: "BEFORE_SHIPPING", payTo: "Orange Money 6 90 00 00 00, Awa F." };
const go = (h: Parameters<typeof call>[0], t: { id: string }, as: Actor, body: unknown = {}) => call(h, { as, params: { id: t.id }, body });
const checked = (t: { id: string; buyer: Actor }, body = {}) => go(receive.POST, t, t.buyer, { confirmConform: true, method: "CASH", ...body });
beforeEach(() => { sent.length = 0; });

describe("paiement direct, à la remise", () => {
  it("va de l'accord à la fin, sans jamais créer de paiement ni de commission", async () => {
    const t = await accepted(HAND);
    expect(await statusOf(t.id)).toBe("SHIPMENT_AUTHORIZED");
    expect((await checked(t, { method: undefined })).status).toBe(422); // il faut dire comment on a payé
    expect((await checked(t)).status).toBe(200);
    expect(await statusOf(t.id)).toBe("RECEIVED");
    expect((await go(answer.POST, t, t.buyer, { received: true })).status).toBe(404); // l'acheteur ne répond pas à la place du vendeur
    expect((await go(answer.POST, t, t.seller, { received: true })).status).toBe(200);
    const row = await db.transaction.findUniqueOrThrow({ where: { id: t.id }, include: { payments: true } });
    expect(row).toMatchObject({ status: "COMPLETED", commissionXaf: 0, totalPaidXaf: 50_000, sellerNetXaf: 50_000, declaredMethod: "CASH", payments: [], isDemo: false });
    expect(row.sellerPaidAt).not.toBeNull();
    expect((await go(review.POST, t, t.buyer, { rating: 5 })).status).toBe(200);
  });
  it("par transporteur, l'acheteur ne confirme rien avant l'envoi", async () => {
    const t = await accepted();
    expect((await checked(t)).status).toBe(409);
    expect((await go(ship.POST, t, t.seller, { carrier: "Agence fictive" })).status).toBe(200);
    expect((await checked(t)).status).toBe(200);
  });
  it("l'acheteur peut refuser le produit, le vendeur ne peut plus annuler après l'envoi", async () => {
    const t = await accepted();
    await go(ship.POST, t, t.seller, { carrier: "Agence fictive" });
    expect((await go(cancel.POST, t, t.seller, { reason: "changé d'avis" })).status).toBe(409);
    expect((await go(cancel.POST, t, t.buyer, { reason: "Écran cassé" })).status).toBe(200);
    expect(await statusOf(t.id)).toBe("CANCELLED");
  });
  it("sans réponse du vendeur pendant 7 jours, la vente se termine sans dire que l'argent est arrivé", async () => {
    const t = await accepted(HAND);
    await checked(t);
    await closeSilent(Date.now() + 6 * 864e5);
    expect(await statusOf(t.id)).toBe("RECEIVED");
    await closeSilent(Date.now() + 8 * 864e5);
    expect(await db.transaction.findUniqueOrThrow({ where: { id: t.id } })).toMatchObject({ status: "COMPLETED", sellerPaidAt: null });
  });
});

describe("paiement direct, avant l'envoi", () => {
  it("demande où payer, et ne le montre qu'à l'acheteur qui a accepté", async () => {
    const seller = await makeUser();
    expect((await call(transactions.POST, { as: seller, body: deal({ payTiming: "BEFORE_SHIPPING" }) })).status).toBe(422);
    const t = await created(EARLY);
    const pub = await call(invitation.GET, { params: { token: t.token } });
    expect(JSON.stringify(pub.data)).not.toContain("6 90 00");
    await call(accept.POST, { as: t.buyer, params: { token: t.token }, body: { acceptTerms: true } });
    expect((await call(detail.GET, { as: t.buyer, params: { id: t.id } })).data.payTo).toContain("6 90 00");
  });
  it("le vendeur n'envoie qu'après avoir confirmé l'argent ; un faux « j'ai payé » revient en arrière", async () => {
    const t = await accepted(EARLY);
    expect(await statusOf(t.id)).toBe("AWAITING_PAYMENT");
    expect((await go(declare.POST, t, t.seller, { method: "CASH" })).status).toBe(409);
    expect((await go(declare.POST, t, t.buyer, { method: "ORANGE_MONEY", reference: "PP1" })).status).toBe(200);
    expect((await go(ship.POST, t, t.seller, { carrier: "Agence" })).status).toBe(409);
    expect((await go(answer.POST, t, t.seller, { received: false })).status).toBe(200);
    expect(await statusOf(t.id)).toBe("AWAITING_PAYMENT");
    await go(declare.POST, t, t.buyer, { method: "ORANGE_MONEY", reference: "PP2" });
    await go(answer.POST, t, t.seller, { received: true });
    expect((await go(cancel.POST, t, t.seller, { reason: "je garde l'argent" })).status).toBe(409);
    await go(ship.POST, t, t.seller, { carrier: "Agence" });
    expect((await go(receive.POST, t, t.buyer, { confirmConform: true })).status).toBe(200);
    expect(await statusOf(t.id)).toBe("COMPLETED");
  });
});

describe("version officielle : rien ne passe par le simulateur", () => {
  it("paiement simulé, webhook et pièce d'identité sont fermés", async () => {
    const t = await accepted(EARLY);
    expect((await startPay(t)).status).toBeGreaterThanOrEqual(400);
    expect(await db.payment.count({ where: { transactionId: t.id } })).toBe(0);
    expect(await statusOf(t.id)).toBe("AWAITING_PAYMENT");
    expect((await call(sandbox.POST, { as: t.buyer, params: { id: randomUUID() }, body: { outcome: "success" } })).status).toBe(404);
    expect((await call(webhook.POST, { params: { provider: "sandbox" }, body: {} })).status).toBe(404);
    expect((await call(identity.POST, { as: t.buyer, body: { documentId: randomUUID() } })).status).toBe(404);
    expect(pay.POST).toBeDefined();
  });
  it("la base refuse un statut d'argent gardé, une commission ou un changement de mode", async () => {
    const t = await accepted(HAND);
    for (const data of [{ status: "PAYOUT_CONFIRMED" as const }, { status: "REFUNDED" as const }, { payTiming: null }, { commissionXaf: 100, commissionBuyerXaf: 100 }])
      await expect(db.transaction.update({ where: { id: t.id }, data })).rejects.toThrow();
  });
  it("une autre personne ne voit rien et ne déclare rien", async () => {
    const t = await accepted(EARLY), other = await makeUser();
    for (const [h, b] of [[declare.POST, { method: "CASH" }], [answer.POST, { received: true }], [receive.POST, { confirmConform: true }]] as const) expect((await go(h, t, other, b)).status).toBe(404);
  });
});

describe("problèmes, score et administrateur", () => {
  const open = async () => {
    const t = await accepted(EARLY);
    await go(declare.POST, t, t.buyer, { method: "MTN_MOMO" });
    const d = await go(dispute.POST, t, t.buyer, { reason: "NOT_RECEIVED", description: "Le vendeur ne répond plus depuis hier.", evidenceIds: [] });
    return { ...t, disputeId: d.data.id as string };
  };
  it("l'équipe clôt ou reprend une vente, mais ne peut ni verser ni rembourser", async () => {
    const admin = await makeAdmin(), t = await open();
    const decide = (outcome: string) => call(resolve.POST, { as: admin, params: { id: t.disputeId }, body: { outcome, reason: "Le vendeur ne répond pas aux demandes.", confirm: true } });
    expect((await decide("REFUND_BUYER")).status).toBe(409);
    expect((await decide("RELEASE_SELLER")).status).toBe(409);
    expect((await decide("CANCEL_DEAL")).status).toBe(200);
    expect(await statusOf(t.id)).toBe("CANCELLED");
    const u = await open();
    await call(resolve.POST, { as: admin, params: { id: u.disputeId }, body: { outcome: "RESUME_TRANSACTION", reason: "Les deux personnes sont d'accord.", confirm: true } });
    expect(await statusOf(u.id)).toBe("PAYMENT_PROCESSING");
  });
  it("dix ventes entre deux amis comptent comme une seule", async () => {
    const t = await accepted(HAND);
    const finish = async (x: { id: string; seller: Actor; buyer: Actor }) => { await checked(x); await go(answer.POST, x, x.seller, { received: true }); };
    await finish(t);
    const one = (await refreshTrustScore(t.seller.id)).score;
    const r = await call(transactions.POST, { as: t.seller, body: deal(HAND) });
    await call(accept.POST, { as: t.buyer, params: { token: r.data.inviteUrl.split("/t/")[1] }, body: { acceptTerms: true } });
    await finish({ ...t, id: r.data.id });
    const two = await refreshTrustScore(t.seller.id);
    expect(two.score).toBe(one); expect(two.factors.deals).toMatchObject({ count: 1, max: 50 });
    expect(Object.values(two.factors).reduce((s, f) => s + f.max, 0)).toBe(100);
  });
  it("seule l'adresse de contact, une fois prouvée, devient administrateur", async () => {
    await db.user.updateMany({ where: { role: "ADMIN" }, data: { role: "USER" } });
    const join = async (email: string) => {
      sent.length = 0;
      expect((await call(register.POST, { body: { firstName: "Awa", lastName: "Fictive", email, password: PASSWORD, acceptTerms: true } })).status).toBeLessThan(300);
      const before = await db.user.findUniqueOrThrow({ where: { email: email.toLowerCase() } });
      expect(before.role).toBe("USER"); // avant la preuve, rien
      const token = sent.at(-1)!.text.match(/token=([\w-]+)|\/([\w-]{30,})/); 
      await call(verify.POST, { body: { token: token![1] ?? token![2] } });
      return db.user.findUniqueOrThrow({ where: { email: email.toLowerCase() } });
    };
    expect((await join("quelquun@exemple.test")).role).toBe("USER");
    expect((await join("equipe@exemple.test"))).toMatchObject({ role: "ADMIN" });
  });
  it("aucun email ne parle d'argent gardé, versé ou remboursé", async () => {
    const t = await accepted(HAND); await checked(t); await go(answer.POST, t, t.seller, { received: true });
    const text = sent.map((m) => `${m.subject} ${m.text}`).join(" ");
    expect(sent.length).toBeGreaterThan(3); expect(text).not.toMatch(/partenaire|versement|rembours|bloqu/i);
  });
});
