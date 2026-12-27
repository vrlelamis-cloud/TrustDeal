import { describe, expect, it } from "vitest";
import * as adminResolve from "@/app/api/v1/admin/disputes/[id]/resolve/route";
import * as adminStatus from "@/app/api/v1/admin/disputes/[id]/status/route";
import * as retry from "@/app/api/v1/admin/payments/[id]/retry/route";
import * as settings from "@/app/api/v1/admin/settings/route";
import * as adminStats from "@/app/api/v1/admin/stats/route";
import * as suspend from "@/app/api/v1/admin/users/[id]/suspend/route";
import * as audit from "@/app/api/v1/admin/audit/route";
import * as identityReview from "@/app/api/v1/admin/verifications/[id]/route";
import * as cron from "@/app/api/v1/cron/maintenance/route";
import * as message from "@/app/api/v1/disputes/[id]/messages/route";
import * as dispute from "@/app/api/v1/disputes/[id]/route";
import * as file from "@/app/api/v1/files/[id]/route";
import * as invitation from "@/app/api/v1/invitations/[token]/route";
import * as identity from "@/app/api/v1/me/identity/route";
import * as me from "@/app/api/v1/me/route";
import * as notifications from "@/app/api/v1/notifications/route";
import * as open from "@/app/api/v1/transactions/[id]/disputes/route";
import * as receive from "@/app/api/v1/transactions/[id]/receive/route";
import { db } from "@/lib/db";
import { getTrustScore } from "@/server/services/trustscore";
import { accepted, call, completed, created, makeAdmin, makeUser, paid, shipped, statusOf, upload, type Actor } from "./helpers";

const complain = (t: { id: string }, as: Actor, over = {}) =>
  call(open.POST, { as, params: { id: t.id }, body: { reason: "DAMAGED", description: "L'écran est cassé à l'arrivée du colis.", ...over } });

describe("litige", () => {
  it("s'ouvre avec une preuve visible des parties seulement", async () => {
    const t = await shipped();
    const evidence = await upload(t.buyer, "DISPUTE_EVIDENCE");
    const d = await complain(t, t.buyer, { evidenceIds: [evidence] });
    expect(d.status).toBe(201);
    expect(await statusOf(t.id)).toBe("DISPUTED");
    const x = await makeUser();
    expect((await call(dispute.GET, { as: x, params: { id: d.data.id } })).status).toBe(404);
    expect((await call(file.GET, { as: x, params: { id: evidence } })).status).toBe(404);
    expect((await call(file.GET, { as: t.seller, params: { id: evidence } })).status).toBe(200);
    expect((await call(message.POST, { as: t.seller, params: { id: d.data.id }, body: { body: "Il était intact au départ." } })).status).toBe(200);
    expect((await call(message.POST, { as: x, params: { id: d.data.id }, body: { body: "Bonjour" } })).status).toBe(404);
  });
  it("bloque la réception et le versement", async () => {
    const t = await shipped();
    await complain(t, t.buyer);
    const r = await call(receive.POST, { as: t.buyer, params: { id: t.id }, body: { confirmConform: true } });
    expect([r.status, r.data.error.code]).toEqual([409, "DISPUTE_OPEN"]);
    expect(await db.payment.count({ where: { transactionId: t.id, kind: "PAYOUT" } })).toBe(0);
  });
  it("impossible avant paiement, après clôture, par un tiers ou en double", async () => {
    const before = await accepted(), done = await completed(), t = await shipped();
    expect((await complain(before, before.buyer)).status).toBe(409);
    expect((await complain(done, done.buyer)).status).toBe(409);
    expect((await complain(t, await makeUser())).status).toBe(404);
    const both = await Promise.all([complain(t, t.buyer), complain(t, t.seller)]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it("ne fait pas baisser le TrustScore", async () => {
    const t = await shipped();
    const before = await getTrustScore(t.buyer.id);
    await complain(t, t.buyer);
    expect((await getTrustScore(t.buyer.id)).score).toBe(before.score);
  });
  it("demande d'informations, réponse, puis remboursement intégral de l'acheteur", async () => {
    const t = await shipped(), admin = await makeAdmin();
    const { data } = await complain(t, t.buyer);
    const params = { id: data.id };
    await call(adminStatus.POST, { as: admin, params, body: { status: "INFO_REQUIRED", message: "Envoie une photo de l'écran." } });
    expect((await db.dispute.findUniqueOrThrow({ where: params })).status).toBe("INFO_REQUIRED");
    await call(message.POST, { as: t.buyer, params, body: { body: "Voici la photo." } });
    expect((await db.dispute.findUniqueOrThrow({ where: params })).status).toBe("UNDER_REVIEW");
    expect((await call(adminResolve.POST, { as: admin, params, body: { outcome: "REFUND_BUYER", reason: "Produit endommagé prouvé." } })).status).toBe(200);
    expect(await statusOf(t.id)).toBe("REFUNDED");
    expect(await db.payment.findMany({ where: { transactionId: t.id, kind: { not: "COLLECTION" } } })).toMatchObject([{ kind: "REFUND", amountXaf: 51_500, status: "CONFIRMED" }]);
    expect((await call(adminResolve.POST, { as: admin, params, body: { outcome: "RELEASE_SELLER", reason: "Changement d'avis tardif." } })).status).toBe(409);
    expect(await db.adminAction.count({ where: { targetId: data.id } })).toBe(2);
    expect(await db.notification.count({ where: { userId: t.seller.id, type: "DISPUTE_UPDATED" } })).toBeGreaterThan(0);
  });
  it("versement au vendeur, ou reprise de la transaction", async () => {
    const admin = await makeAdmin();
    const a = await shipped(), da = await complain(a, a.seller, { reason: "DELIVERY_DISAGREEMENT" });
    await call(adminResolve.POST, { as: admin, params: { id: da.data.id }, body: { outcome: "RELEASE_SELLER", reason: "Livraison prouvée par reçu." } });
    expect(await statusOf(a.id)).toBe("PAYOUT_CONFIRMED");
    const b = await shipped(), dbb = await complain(b, b.buyer);
    await call(adminResolve.POST, { as: admin, params: { id: dbb.data.id }, body: { outcome: "RESUME_TRANSACTION", reason: "Accord trouvé entre les parties." } });
    expect(await statusOf(b.id)).toBe("SHIPPED");
    expect((await call(receive.POST, { as: b.buyer, params: { id: b.id }, body: { confirmConform: true } })).status).toBe(200);
  });
  it("un administrateur ne juge pas sa propre transaction", async () => {
    const t = await shipped();
    const { data } = await complain(t, t.buyer);
    await db.user.update({ where: { id: t.seller.id }, data: { role: "ADMIN", permissions: ["DISPUTES_MANAGE"] } });
    await db.session.updateMany({ where: { userId: t.seller.id }, data: { confirmedAt: new Date() } });
    expect((await call(adminResolve.POST, { as: t.seller, params: { id: data.id }, body: { outcome: "RELEASE_SELLER", reason: "Je me donne raison." } })).status).toBe(409);
  });
});

describe("administration", () => {
  it("refusée aux utilisateurs, et limitée à chaque permission", async () => {
    const u = await makeUser(), limited = await makeAdmin(["AUDIT_READ"]);
    expect((await call(adminStats.GET, {})).status).toBe(401);
    expect((await call(adminStats.GET, { as: u })).status).toBe(403);
    expect((await call(adminStats.GET, { as: limited })).status).toBe(403);
    expect((await call(audit.GET, { as: limited })).status).toBe(200);
    expect((await call(suspend.POST, { as: limited, params: { id: u.id }, body: { reason: "Sans permission" } })).status).toBe(403);
  });
  it("statistiques : chiffres exacts de la base", async () => {
    const { data } = await call(adminStats.GET, { as: await makeAdmin() });
    expect(data.transactions).toBe(await db.transaction.count());
    expect(data.completed).toBe(await db.transaction.count({ where: { status: "PAYOUT_CONFIRMED" } }));
    const rows = await db.transaction.findMany({ where: { status: "PAYOUT_CONFIRMED" } });
    expect(data.commissionsXaf).toBe(rows.reduce((s, t) => s + t.commissionXaf, 0));
  });
  it("suspension : sessions coupées et lien public désactivé", async () => {
    const t = await created(), admin = await makeAdmin();
    expect((await call(suspend.POST, { as: admin, params: { id: t.seller.id }, body: { reason: "Arnaque signalée" } })).status).toBe(200);
    expect((await call(me.GET, { as: t.seller })).status).toBe(401);
    expect((await call(invitation.GET, { params: { token: t.token } })).data.deal).toBeNull();
  });
  it("changer la commission ne touche pas les transactions existantes", async () => {
    const admin = await makeAdmin(), old = await created();
    const put = (commissionBps: number) => call(settings.PUT, { as: admin, method: "PUT", body: { commissionBps, defaultFeePayer: "BUYER", invitationHours: 72, reason: "Test du taux" } });
    expect((await put(500)).status).toBe(200);
    const fresh = await created();
    await put(300);
    const xaf = async (id: string) => (await db.transaction.findUniqueOrThrow({ where: { id } })).commissionXaf;
    expect([await xaf(old.id), await xaf(fresh.id)]).toEqual([1_500, 2_500]);
    expect((await put(2001)).status).toBe(422);
  });
  it("versement échoué : relance possible, une seule sortie d'argent", async () => {
    const t = await shipped(), admin = await makeAdmin();
    await db.transaction.update({ where: { id: t.id }, data: { status: "RECEIVED" } });
    const failed = await db.payment.create({ data: { transactionId: t.id, kind: "PAYOUT", status: "FAILED", provider: "sandbox", amountXaf: 50_000, idempotencyKey: `payout:${t.id}:1`, isSandbox: true } });
    const r = await Promise.all([1, 2].map(() => call(retry.POST, { as: admin, params: { id: failed.id }, body: { reason: "Relance après panne" } })));
    expect(r.some((x) => x.status === 200)).toBe(true);
    expect(await db.payment.count({ where: { transactionId: t.id, kind: "PAYOUT", status: "CONFIRMED" } })).toBe(1);
    expect(await statusOf(t.id)).toBe("PAYOUT_CONFIRMED");
  });
});

describe("identité", () => {
  it("jamais validée automatiquement ; pièce privée, effacée après décision", async () => {
    const u = await makeUser(), other = await makeUser(), admin = await makeAdmin();
    const doc = await upload(u, "IDENTITY_DOCUMENT");
    await call(identity.POST, { as: u, body: { documentId: doc } });
    const v = await db.userVerification.findFirstOrThrow({ where: { userId: u.id, type: "IDENTITY" } });
    expect(v.status).toBe("PENDING");
    expect((await getTrustScore(u.id)).factors.identity.verified).toBe(false);
    expect((await call(file.GET, { as: other, params: { id: doc } })).status).toBe(404);
    expect((await call(file.GET, { params: { id: doc } })).status).toBe(404);
    expect((await call(file.GET, { as: await makeAdmin(["AUDIT_READ"]), params: { id: doc } })).status).toBe(404);
    expect((await call(file.GET, { as: admin, params: { id: doc } })).status).toBe(200);
    expect(await db.auditLog.count({ where: { action: "identity.document_viewed", targetId: doc } })).toBe(1);
    await call(identityReview.POST, { as: admin, params: { id: v.id }, body: { decision: "APPROVED", reason: "Document lisible" } });
    expect((await getTrustScore(u.id)).factors.identity.verified).toBe(true);
    expect((await db.storedFile.findUniqueOrThrow({ where: { id: doc } })).data).toBeNull();
  });
});

describe("garanties de la base", () => {
  it("journaux non modifiables", async () => {
    await expect(db.auditLog.deleteMany({})).rejects.toThrow();
    await expect(db.adminAction.updateMany({ data: { reason: "réécrit" } })).rejects.toThrow();
    await expect(db.transactionEvent.deleteMany({})).rejects.toThrow();
  });
  it("montants figés, transaction close figée, suppression impossible", async () => {
    const t = await completed();
    await expect(db.transaction.update({ where: { id: t.id }, data: { sellerNetXaf: 1 } })).rejects.toThrow();
    await expect(db.transaction.update({ where: { id: t.id }, data: { status: "SHIPPED" } })).rejects.toThrow();
    await db.transactionEvent.count();
    await expect(db.transaction.delete({ where: { id: t.id } })).rejects.toThrow();
  });
  it("versement ET remboursement impossibles ensemble", async () => {
    const t = await completed();
    await expect(db.payment.create({ data: { transactionId: t.id, kind: "REFUND", provider: "sandbox", amountXaf: 51_500, idempotencyKey: `x:${t.id}`, isSandbox: true } })).rejects.toThrow();
  });
});

describe("notifications et tâche planifiée", () => {
  it("sans montant ni donnée personnelle", async () => {
    const t = await paid();
    const { data } = await call(notifications.GET, { as: t.seller });
    expect(data.items.length).toBeGreaterThanOrEqual(2);
    const s = data.items.map((n: { title: string; message: string }) => n.title + n.message).join(" ");
    expect(s).not.toMatch(/@|\+237|FCFA|\d{4,}/);
    expect(data.items[0].link).toBe(`/transactions/${t.id}`);
  });
  it("tâche planifiée protégée par secret", async () => {
    expect((await call(cron.POST, { raw: "{}" })).status).toBe(404);
    expect((await call(cron.POST, { raw: "{}", headers: { "x-cron-secret": "cron-de-test-cron-de-test" } })).status).toBe(200);
  });
});
