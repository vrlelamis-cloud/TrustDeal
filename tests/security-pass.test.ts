import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import * as adminSettings from "@/app/api/v1/admin/settings/route";
import * as adminUsers from "@/app/api/v1/admin/users/route";
import * as suspend from "@/app/api/v1/admin/users/[id]/suspend/route";
import * as forgot from "@/app/api/v1/auth/forgot-password/route";
import * as login from "@/app/api/v1/auth/login/route";
import * as register from "@/app/api/v1/auth/register/route";
import * as reset from "@/app/api/v1/auth/reset-password/route";
import * as confirm from "@/app/api/v1/me/confirm/route";
import * as me from "@/app/api/v1/me/route";
import * as transactions from "@/app/api/v1/transactions/route";
import * as webhook from "@/app/api/v1/webhooks/payments/[provider]/route";
import { db, QUERY_TIMEOUT } from "@/lib/db";
import { onRequestError } from "@/instrumentation";
import { hashPassword, hashScrypt, verifyPassword } from "@/server/crypto";
import { call, deal, makeAdmin, makeUser, PASSWORD } from "./helpers";

const alerts = (kind: string) => db.auditLog.count({ where: { action: `alert.${kind}` } });
const resetToken = async (userId: string) => (await db.outboxMessage.findFirstOrThrow({ where: { userId, link: { contains: "reinitialisation" } }, orderBy: { createdAt: "desc" } })).link!.split("token=")[1];

describe("mots de passe", () => {
  it("nouveau mot de passe : Argon2id, jamais lisible", async () => {
    const h = await hashPassword(PASSWORD);
    expect(h).toMatch(/^\$argon2id\$/);
    expect(h).not.toContain(PASSWORD);
    expect([await verifyPassword(PASSWORD, h), await verifyPassword("autre-2026", h)]).toEqual([true, false]);
  });
  it("ancien format accepté une fois, puis remplacé par Argon2id à la connexion", async () => {
    const u = await makeUser({ passwordHash: await hashScrypt(PASSWORD) });
    expect((await call(login.POST, { body: { email: u.email, password: PASSWORD } })).status).toBe(200);
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).passwordHash).toMatch(/^\$argon2id\$/);
    expect((await call(login.POST, { body: { email: u.email, password: PASSWORD } })).status).toBe(200);
  });
  it("lien de réinitialisation : 15 minutes, « expiré » puis « déjà servi »", async () => {
    const u = await makeUser();
    await call(forgot.POST, { body: { email: u.email } });
    const row = await db.authToken.findFirstOrThrow({ where: { userId: u.id, purpose: "PASSWORD_RESET" } });
    expect(Math.round((row.expiresAt.getTime() - Date.now()) / 60_000)).toBe(15);
    const token = await resetToken(u.id), body = { token, password: "Nouveau-secret-2026" };
    await db.authToken.update({ where: { id: row.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await call(reset.POST, { body })).data.error.message).toContain("expiré");
    await db.authToken.update({ where: { id: row.id }, data: { expiresAt: new Date(Date.now() + 60_000) } });
    expect((await call(reset.POST, { body })).status).toBe(200);
    expect((await call(reset.POST, { body })).data.error.message).toContain("déjà servi");
  });
});

describe("administration", () => {
  const body = { reason: "Compte signalé plusieurs fois" };
  it("action sensible : refusée tant que le mot de passe n'est pas reconfirmé", async () => {
    const admin = await makeAdmin(undefined, false), target = await makeUser();
    const go = () => call(suspend.POST, { as: admin, params: { id: target.id }, body });
    expect((await go()).data.error.code).toBe("CONFIRM_PASSWORD");
    expect((await call(confirm.POST, { as: admin, body: { password: "Mauvais-2026" } })).status).toBe(400);
    expect((await go()).status).toBe(403);
    expect((await call(confirm.POST, { as: admin, body: { password: PASSWORD } })).status).toBe(200);
    const before = await alerts("admin_sensitive");
    expect((await go()).status).toBe(200);
    expect(await alerts("admin_sensitive")).toBe(before + 1);
    await db.session.updateMany({ where: { userId: admin.id }, data: { confirmedAt: new Date(Date.now() - 11 * 60_000) } });
    expect((await go()).status).toBe(403);
  });
  it("confirmer son mot de passe ne donne aucun droit d'administrateur", async () => {
    const u = await makeUser(), other = await makeUser();
    await call(confirm.POST, { as: u, body: { password: PASSWORD } });
    expect((await call(suspend.POST, { as: u, params: { id: other.id }, body })).data.error.code).toBe("FORBIDDEN");
    expect((await call(adminSettings.GET, { as: u })).status).toBe(403);
    expect((await call(adminUsers.GET, {})).status).toBe(401);
  });
});

describe("alertes", () => {
  it("5 échecs de connexion rapprochés : une seule alerte, vue par l'administrateur", async () => {
    const u = await makeUser(), admin = await makeAdmin(), before = await alerts("login_burst");
    await Promise.all(Array.from({ length: 6 }, () => call(login.POST, { body: { email: u.email, password: "Mauvais-2026" } })));
    expect(await alerts("login_burst")).toBe(before + 1);
    expect(await db.notification.count({ where: { userId: admin.id, type: "SECURITY_ALERT" } })).toBeGreaterThan(0);
  });
  it("3 faux webhooks de paiement : refusés, puis alerte", async () => {
    await db.rateLimit.deleteMany({ where: { key: { startsWith: "alert-webhook_forged" } } });
    const before = await alerts("webhook_forged");
    for (let i = 0; i < 3; i++)
      expect((await call(webhook.POST, { raw: JSON.stringify({ id: `faux-${i}`, ref: "SBX-1", type: "paid", amount: 0 }), params: { provider: "sandbox" }, headers: { "x-sandbox-timestamp": String(Math.floor(Date.now() / 1000)), "x-sandbox-signature": "faux" } })).status).toBe(401);
    expect(await alerts("webhook_forged")).toBe(before + 1);
  });
});

describe("erreurs du site", () => {
  it("10 pages en erreur : une alerte", async () => {
    await db.rateLimit.deleteMany({ where: { key: { startsWith: "alert-server_errors" } } });
    process.env.NEXT_RUNTIME = "nodejs";
    const before = await alerts("server_errors");
    for (let i = 0; i < 11; i++) await onRequestError(new Error("panne provoquée"), { path: "/accueil", method: "GET" });
    expect(await alerts("server_errors")).toBe(before + 1);
  });
});

describe("abus et fuites", () => {
  it("inscriptions : bloquées après 10 par heure depuis la même adresse", async () => {
    const ip = { "x-forwarded-for": "203.0.113.77" }, codes: number[] = [];
    for (let i = 0; i < 12; i++) codes.push((await call(register.POST, { headers: ip, body: { firstName: "A" } })).status);
    expect(codes.filter((c) => c === 429)).toHaveLength(2);
  });
  it("aucune réponse ne contient de mot de passe, jeton ou session", async () => {
    const u = await makeUser();
    for (const r of [await call(me.GET, { as: u }), await call(login.POST, { body: { email: u.email, password: PASSWORD } }), await call(transactions.POST, { as: u, body: deal() }), await call(adminUsers.GET, { as: await makeAdmin() })])
      expect(JSON.stringify(r.data)).not.toMatch(/argon2|scrypt|passwordHash|tokenHash|sessionId|confirmedAt/);
  });
  it("texte piégé : gardé comme du texte, la base reste intacte", async () => {
    const u = await makeUser(), name = `'; DROP TABLE "User"; -- <script>alert(1)</script>`;
    const r = await call(transactions.POST, { as: u, body: deal({ name }) });
    expect(r.status).toBe(201);
    expect((await db.product.findFirstOrThrow({ where: { sellerId: u.id } })).name).toBe(name);
    expect(await db.user.count()).toBeGreaterThan(0);
  });
  it("requête trop lente : abandonnée, et le site répond toujours", async () => {
    const start = Date.now();
    await expect(db.$queryRaw`SELECT pg_sleep(20)::text`).rejects.toThrow();
    expect(Date.now() - start).toBeLessThan(QUERY_TIMEOUT + 3000);
    expect(await db.user.count()).toBeGreaterThan(0);
  });
  it("les recherches principales passent par un index", async () => {
    const plans = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL enable_seqscan = off`;
      const id = "00000000-0000-4000-8000-000000000000";
      return Promise.all([
        tx.$queryRawUnsafe(`EXPLAIN SELECT * FROM "Transaction" WHERE "sellerId" = '${id}'`), tx.$queryRawUnsafe(`EXPLAIN SELECT * FROM "Transaction" WHERE "buyerId" = '${id}'`),
        tx.$queryRawUnsafe(`EXPLAIN SELECT * FROM "User" WHERE "email" = 'x'`), tx.$queryRawUnsafe(`EXPLAIN SELECT * FROM "Notification" WHERE "userId" = '${id}' ORDER BY "createdAt" DESC`),
        tx.$queryRawUnsafe(`EXPLAIN SELECT * FROM "Session" WHERE "tokenHash" = 'x'`),
      ]);
    });
    for (const p of plans) expect(JSON.stringify(p)).toMatch(/Index/);
  });
  it("un secret ne peut pas entrer dans le dépôt", () => {
    expect(execFileSync("node", ["scripts/check-secrets.mjs", "--all"], { encoding: "utf8" })).toContain("Aucun secret");
  });
});
