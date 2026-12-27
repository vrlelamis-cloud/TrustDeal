import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import * as forgot from "@/app/api/v1/auth/forgot-password/route";
import * as login from "@/app/api/v1/auth/login/route";
import * as logout from "@/app/api/v1/auth/logout/route";
import * as otpRequest from "@/app/api/v1/auth/otp/request/route";
import * as otpVerify from "@/app/api/v1/auth/otp/verify/route";
import * as register from "@/app/api/v1/auth/register/route";
import * as reset from "@/app/api/v1/auth/reset-password/route";
import * as verify from "@/app/api/v1/auth/verify-email/route";
import * as me from "@/app/api/v1/me/route";
import * as phoneRequest from "@/app/api/v1/me/phone/request/route";
import * as phoneVerify from "@/app/api/v1/me/phone/verify/route";
import * as transactions from "@/app/api/v1/transactions/route";
import { db } from "@/lib/db";
import { call, completed, created, deal, makeUser, PASSWORD } from "./helpers";

const account = () => ({ firstName: "Junior", lastName: "Fictif", email: `test-${randomUUID()}@exemple.test`, password: PASSWORD, acceptTerms: true });
const lastMail = (userId: string) => db.outboxMessage.findFirstOrThrow({ where: { userId }, orderBy: { createdAt: "desc" } });
const tokenIn = (url: string | null) => new URL(url!).searchParams.get("token")!;
const cookieToken = (h: Headers) => h.get("set-cookie")!.match(/td_session=([^;]+)/)![1];

describe("inscription", () => {
  it("crée le compte, ouvre une session HttpOnly et ne renvoie pas le jeton au web", async () => {
    const a = account();
    const r = await call(register.POST, { body: a });
    expect(r.status).toBe(201);
    expect(r.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax/);
    expect(r.data.token).toBeUndefined();
    const u = await db.user.findUniqueOrThrow({ where: { email: a.email } });
    expect(u.passwordHash).toMatch(/^\$argon2id\$/);
    expect(u.role).toBe("USER");
    expect(u.emailVerifiedAt).toBeNull();
  });
  it("ignore un rôle administrateur envoyé par le client", async () => {
    const a = account();
    await call(register.POST, { body: { ...a, role: "ADMIN", permissions: ["AUDIT_READ"] } });
    expect(await db.user.findUniqueOrThrow({ where: { email: a.email } })).toMatchObject({ role: "USER", permissions: [] });
  });
  it("refuse un email déjà pris et des champs invalides", async () => {
    const a = account();
    await call(register.POST, { body: a });
    expect((await call(register.POST, { body: { ...a, email: a.email.toUpperCase() } })).status).toBe(409);
    const bad = await call(register.POST, { body: { ...a, email: "pas-un-email", password: "123", acceptTerms: false } });
    expect(bad.status).toBe(422);
    expect(Object.keys(bad.data.error.fields).sort()).toEqual(["acceptTerms", "email", "password"]);
  });
  it("email : le lien fonctionne une seule fois, et rien n'est possible avant", async () => {
    const r = await call(register.POST, { body: account() });
    const actor = { id: r.data.user.id, email: "", token: cookieToken(r.headers) };
    expect((await call(transactions.POST, { as: actor, body: deal() })).data.error.code).toBe("EMAIL_NOT_VERIFIED");
    const token = tokenIn((await lastMail(actor.id)).link);
    expect((await call(verify.POST, { body: { token } })).status).toBe(200);
    expect((await call(verify.POST, { body: { token } })).status).toBe(400);
    expect((await call(transactions.POST, { as: actor, body: deal() })).status).toBe(201);
  });
});

describe("connexion", () => {
  it("accepte le bon mot de passe, refuse le mauvais et l'inconnu avec le même message", async () => {
    const u = await makeUser();
    const ok = await call(login.POST, { body: { email: u.email, password: PASSWORD } });
    expect(ok.status).toBe(200);
    const wrong = await call(login.POST, { body: { email: u.email, password: "Mauvais-2026" } });
    const unknown = await call(login.POST, { body: { email: "inconnu@exemple.test", password: "Mauvais-2026" } });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.data).toEqual(unknown.data);
  });
  it("bloque après 6 essais, même avec le bon mot de passe ensuite", async () => {
    const u = await makeUser();
    const tries = await Promise.all(Array.from({ length: 10 }, () => call(login.POST, { body: { email: u.email, password: "Mauvais-2026" } })));
    expect(tries.filter((t) => t.status === 401)).toHaveLength(6);
    expect((await call(login.POST, { body: { email: u.email, password: PASSWORD } })).status).toBe(429);
  });
  it("« Rester connecté » : 14 jours par défaut, 12 heures et cookie temporaire si décoché", async () => {
    const u = await makeUser();
    const hours = async () => ((await db.session.findFirstOrThrow({ where: { userId: u.id }, orderBy: { createdAt: "desc" } })).expiresAt.getTime() - Date.now()) / 36e5;
    const long = await call(login.POST, { body: { email: u.email, password: PASSWORD } });
    expect(long.headers.get("set-cookie")).toContain("Max-Age=1209600");
    expect(Math.round(await hours())).toBe(336);
    const short = await call(login.POST, { body: { email: u.email, password: PASSWORD, remember: false } });
    expect(short.headers.get("set-cookie")).not.toContain("Max-Age");
    expect(short.headers.get("set-cookie")).toContain("HttpOnly");
    expect(Math.round(await hours())).toBe(12);
  });
  it("déconnexion : la session est détruite côté serveur", async () => {
    const u = await makeUser();
    expect((await call(me.GET, { as: u })).status).toBe(200);
    await call(logout.POST, { as: u, body: {} });
    expect((await call(me.GET, { as: u })).status).toBe(401);
  });
  it("CSRF : une requête d'un autre site est refusée", async () => {
    const u = await makeUser();
    expect((await call(transactions.POST, { as: u, body: deal(), headers: { origin: "https://pirate.example" } })).status).toBe(403);
    const sansOrigine = await call(transactions.POST, { as: u, body: deal(), headers: { origin: "", "x-client": "mobile" } });
    expect(sansOrigine.status).toBe(403);
  });
  it("appli mobile : jeton Bearer, sans cookie", async () => {
    const u = await makeUser();
    const r = await call(login.POST, { body: { email: u.email, password: PASSWORD }, headers: { origin: "", "x-client": "mobile" } });
    expect(r.headers.get("set-cookie")).toBeNull();
    expect((await call(me.GET, { headers: { authorization: `Bearer ${r.data.token}` } })).data.user.email).toBe(u.email);
  });
});

describe("mot de passe oublié", () => {
  it("même réponse si le compte n'existe pas ; le lien déconnecte partout et sert une fois", async () => {
    const u = await makeUser();
    const a = await call(forgot.POST, { body: { email: u.email } });
    const b = await call(forgot.POST, { body: { email: "personne@exemple.test" } });
    expect(a.data).toEqual(b.data);
    const token = tokenIn((await lastMail(u.id)).link);
    expect((await call(reset.POST, { body: { token, password: "Nouveau-2026!" } })).status).toBe(200);
    expect((await call(me.GET, { as: u })).status).toBe(401);
    expect((await call(login.POST, { body: { email: u.email, password: "Nouveau-2026!" } })).status).toBe(200);
    expect((await call(reset.POST, { body: { token, password: "Encore-2026!" } })).status).toBe(400);
  });
  it("lien expiré refusé", async () => {
    const u = await makeUser();
    await call(forgot.POST, { body: { email: u.email } });
    await db.authToken.updateMany({ where: { userId: u.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await call(reset.POST, { body: { token: tokenIn((await lastMail(u.id)).link), password: "Nouveau-2026!" } })).status).toBe(400);
  });
});

describe("téléphone (simulateur SMS)", () => {
  it("vérifie puis connecte avec un code ; 5 essais au plus", async () => {
    const u = await makeUser();
    const phone = `6${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
    await call(phoneRequest.POST, { as: u, body: { phone } });
    const code = (await lastMail(u.id)).body!.match(/\d{6}/)![0];
    expect((await call(phoneVerify.POST, { as: u, body: { phone: "699999999", code } })).status).toBe(400);
    expect((await call(phoneVerify.POST, { as: u, body: { phone, code } })).status).toBe(200);
    await call(otpRequest.POST, { body: { phone } });
    const code2 = (await lastMail(u.id)).body!.match(/\d{6}/)![0];
    const wrong = code2 === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect((await call(otpVerify.POST, { body: { phone, code: wrong } })).status).toBe(400);
    expect((await call(otpVerify.POST, { body: { phone, code: code2 } })).status).toBe(400);
  });
});

describe("suppression de compte", () => {
  it("refusée avec une transaction en cours, anonymise sinon sans toucher à l'historique", async () => {
    const open = await created();
    expect((await call(me.DELETE, { as: open.seller, method: "DELETE", body: { password: PASSWORD } })).status).toBe(409);
    const done = await completed();
    expect((await call(me.DELETE, { as: done.seller, method: "DELETE", body: { password: PASSWORD } })).status).toBe(200);
    expect(await db.user.findUniqueOrThrow({ where: { id: done.seller.id } })).toMatchObject({ status: "DELETED", firstName: "Compte" });
    expect(await db.payment.count({ where: { transactionId: done.id } })).toBe(2);
  });
});
