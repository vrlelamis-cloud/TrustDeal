import type { TokenPurpose, VerificationType } from "@/generated/prisma/enums";
import type { z } from "zod";
import { db, isUniqueViolation, type Tx } from "@/lib/db";
import { env, isDirectMode } from "@/lib/env";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import { CLOSED } from "@/lib/status";
import { AppError, conflict, notFound } from "@/lib/errors";
import type { registerSchema } from "@/lib/validation";
import { audit } from "../audit";
import { watch } from "../alerts";
import { fakeVerify, hashPassword, needsRehash, hmac, otpCode, randomToken, sha256, verifyPassword } from "../crypto";
import { sendEmail, sendSms, smsAvailable } from "../notify/outbox";
import { clearLimit, enforce, hit, tooMany, type Limit } from "../rate-limit";
import { createSession, type SessionUser } from "../session";
import { assertOwnFiles } from "../files";
import { refreshTrustScore } from "./trustscore";
import { notify } from "../notify";

const LOGIN: Limit = { name: "login-account", max: 6, windowSec: 900 };
const RESET: Limit = { name: "reset-account", max: 3, windowSec: 3600 };
const OTP_SEND: Limit = { name: "otp-send", max: 3, windowSec: 900 };
const VERIFY_SEND: Limit = { name: "verify-send", max: 5, windowSec: 3600 };

const badLogin = () => new AppError(401, "BAD_CREDENTIALS", "Email ou mot de passe incorrect.", "Wrong email or password.");
const badToken = (used = false) => used
  ? new AppError(400, "BAD_TOKEN", "Ce lien a déjà servi. Demandes-en un nouveau.", "This link was already used. Request a new one.")
  : new AppError(400, "BAD_TOKEN", "Ce lien a expiré. Demandes-en un nouveau.", "This link has expired. Request a new one.");
const badCode = () => new AppError(400, "BAD_CODE", "Code incorrect ou expiré.", "Wrong or expired code.");
const suspended = () => new AppError(403, "SUSPENDED", "Ce compte est suspendu. Contacte l'assistance TrustDeal.", "This account is suspended. Contact TrustDeal support.");

async function issueToken(userId: string, purpose: TokenPurpose, minutes: number, value = randomToken(32)) {
  await db.authToken.deleteMany({ where: { userId, purpose } });
  // Un code à 6 chiffres est lié au compte pour rester unique et inutilisable ailleurs
  const tokenHash = value.length === 6 ? hmac(`${purpose}:${userId}:${value}`) : sha256(value);
  await db.authToken.create({ data: { userId, purpose, tokenHash, expiresAt: new Date(Date.now() + minutes * 60_000) } });
  return value;
}

/** Usage unique garanti par la mise à jour conditionnelle. */
async function consume(tx: Tx, token: string, purpose: TokenPurpose) {
  const row = await tx.authToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!row || row.purpose !== purpose || row.user.status !== "ACTIVE") throw badToken();
  const { count } = await tx.authToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
  if (count !== 1) throw badToken(!!row.usedAt);
  return row.user;
}

const approve = (tx: Tx, userId: string, type: VerificationType, method: string) =>
  tx.userVerification.create({ data: { userId, type, method, status: "APPROVED", reviewedAt: new Date() } });

export async function sendVerification(user: { id: string; email: string; locale: string }) {
  await enforce(VERIFY_SEND, user.id);
  const token = await issueToken(user.id, "EMAIL_VERIFICATION", 24 * 60);
  const en = user.locale === "EN";
  await sendEmail({
    userId: user.id, to: user.email, link: `${env().APP_URL}/verifier-email?token=${token}`,
    subject: en ? "Confirm your email address" : "Confirme ton adresse email",
    body: en ? "Open this link to confirm your address. It works for 24 hours." : "Ouvre ce lien pour confirmer ton adresse. Il fonctionne pendant 24 heures.",
  });
}

export async function register(input: z.infer<typeof registerSchema>, meta: { ipHash: string; userAgent: string | null; lang: string }) {
  const passwordHash = await hashPassword(input.password);
  let user;
  try {
    user = await db.user.create({
      data: {
        email: input.email, passwordHash, firstName: input.firstName, lastName: input.lastName, city: input.city,
        locale: meta.lang === "en" ? "EN" : "FR", termsAcceptedAt: new Date(),
      },
    });
  } catch (e) {
    if (isUniqueViolation(e))
      throw new AppError(409, "EMAIL_TAKEN", "Un compte existe déjà avec cet email. Connecte-toi.", "An account already exists with this email. Log in.", { email: meta.lang === "en" ? "Email already used" : "Email déjà utilisé" });
    throw e;
  }
  await audit({ action: "auth.registered", actorId: user.id, ipHash: meta.ipHash });
  await watch("signup_wave", 100, 3600, "all");
  await sendVerification(user);
  await refreshTrustScore(user.id);
  return { user, token: await createSession(user.id, meta.userAgent) };
}

export async function login(email: string, password: string, meta: { ipHash: string; userAgent: string | null; remember?: boolean }) {
  // Compté avant la vérification : des essais simultanés ne contournent pas la limite
  const attempts = await hit(LOGIN, email);
  if (attempts > LOGIN.max) {
    if (attempts === LOGIN.max + 1) await audit({ action: "auth.locked", ipHash: meta.ipHash, metadata: { compte: hmac(email).slice(0, 16) } });
    throw tooMany();
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.status === "DELETED") { await fakeVerify(password); await watch("login_burst", 30, 600, `ip:${meta.ipHash}`); throw badLogin(); }
  if (!(await verifyPassword(password, user.passwordHash))) {
    await audit({ action: "auth.login_failed", actorId: user.id, ipHash: meta.ipHash });
    await watch("login_burst", 5, 120, user.id);
    throw badLogin();
  }
  if (user.status === "SUSPENDED") throw suspended();
  await clearLimit(LOGIN, email);
  if (needsRehash(user.passwordHash)) await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  await audit({ action: "auth.login", actorId: user.id, ipHash: meta.ipHash });
  return { user, token: await createSession(user.id, meta.userAgent, meta.remember) };
}

export async function logout(user: SessionUser | null) {
  if (!user) return;
  await db.session.deleteMany({ where: { id: user.sessionId } });
  await audit({ action: "auth.logout", actorId: user.id });
}

/** Réponse identique que le compte existe ou non. */
export async function forgotPassword(email: string, ipHash: string) {
  if ((await hit(RESET, email)) > RESET.max) return;
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.status !== "ACTIVE") return;
  const token = await issueToken(user.id, "PASSWORD_RESET", 15);
  const en = user.locale === "EN";
  await sendEmail({
    userId: user.id, to: user.email, link: `${env().APP_URL}/reinitialisation?token=${token}`,
    subject: en ? "Choose a new password" : "Choisis un nouveau mot de passe",
    body: en ? "Open this link within 15 minutes. If you did not ask for it, ignore this message." : "Ouvre ce lien dans les 15 minutes. Si tu n'as rien demandé, ignore ce message.",
  });
  await audit({ action: "auth.reset_requested", actorId: user.id, ipHash });
}

export async function resetPassword(token: string, password: string, ipHash: string) {
  const passwordHash = await hashPassword(password);
  const user = await db.$transaction(async (tx) => {
    const u = await consume(tx, token, "PASSWORD_RESET");
    await tx.user.update({ where: { id: u.id }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: u.id } }); // déconnecte tous les appareils
    await audit({ action: "auth.password_reset", actorId: u.id, ipHash }, tx);
    return u;
  });
  await clearLimit(LOGIN, user.email);
}

export async function verifyEmail(token: string) {
  const user = await db.$transaction(async (tx) => {
    const u = await consume(tx, token, "EMAIL_VERIFICATION");
    if (!u.emailVerifiedAt) {
      await tx.user.update({ where: { id: u.id }, data: { emailVerifiedAt: new Date() } });
      await approve(tx, u.id, "EMAIL", "email-link");
      await audit({ action: "auth.email_verified", actorId: u.id }, tx);
      // Version officielle : la personne qui prouve posséder l'adresse de contact devient l'administrateur, si aucun n'existe
      if (isDirectMode() && u.email === env().CONTACT_EMAIL && !(await tx.user.count({ where: { role: "ADMIN" } }))) {
        await tx.user.update({ where: { id: u.id }, data: { role: "ADMIN", permissions: ALL_PERMISSIONS } });
        await audit({ action: "admin.created", actorType: "SYSTEM", targetType: "User", targetId: u.id }, tx);
      }
    }
    return u;
  });
  await refreshTrustScore(user.id);
}

export async function changePassword(user: SessionUser, current: string, next: string) {
  await enforce({ name: "pwd-change", max: 6, windowSec: 900 }, user.id);
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(current, row.passwordHash)))
    throw new AppError(400, "BAD_PASSWORD", "Ton mot de passe actuel est incorrect.", "Your current password is wrong.");
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  await db.session.deleteMany({ where: { userId: user.id, id: { not: user.sessionId } } });
  await audit({ action: "auth.password_changed", actorId: user.id });
}

/** Redemande le mot de passe avant une action sensible. Valable 10 minutes, pour cette session seulement. */
export async function confirmPassword(user: SessionUser, password: string, ipHash: string) {
  await enforce({ name: "pwd-confirm", max: 6, windowSec: 900 }, user.id);
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(password, row.passwordHash)))
    throw new AppError(400, "BAD_PASSWORD", "Mot de passe incorrect.", "Wrong password.", { password: "Mot de passe incorrect." });
  await db.session.update({ where: { id: user.sessionId }, data: { confirmedAt: new Date() } });
  await audit({ action: "auth.confirmed", actorId: user.id, ipHash });
}

/* ---------- Téléphone (code à usage unique) ---------- */

const requireSms = () => {
  if (!smsAvailable())
    throw new AppError(503, "SMS_UNAVAILABLE", "La vérification par SMS n'est pas encore disponible.", "SMS verification is not available yet.");
};
async function sendCode(user: { id: string; locale: string }, phone: string, purpose: "PHONE_VERIFICATION" | "PHONE_LOGIN") {
  const code = await issueToken(user.id, purpose, 10, otpCode());
  await sendSms({
    userId: user.id, to: phone, subject: user.locale === "EN" ? "Your TrustDeal code" : "Ton code TrustDeal",
    body: user.locale === "EN" ? `Code: ${code}. Never share it.` : `Code : ${code}. Ne le donne à personne.`,
  });
}
async function checkCode(userId: string, purpose: "PHONE_VERIFICATION" | "PHONE_LOGIN", code: string) {
  const row = await db.authToken.findFirst({ where: { userId, purpose, usedAt: null, expiresAt: { gt: new Date() } } });
  if (!row) throw badCode();
  // Réserve un essai avant de comparer : 5 essais au plus, même en parallèle
  const slot = await db.authToken.updateMany({ where: { id: row.id, attempts: { lt: 5 } }, data: { attempts: { increment: 1 } } });
  if (slot.count !== 1 || row.tokenHash !== hmac(`${purpose}:${userId}:${code}`)) throw badCode();
  const { count } = await db.authToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (count !== 1) throw badCode();
}

export async function requestPhoneVerification(user: SessionUser, phone: string) {
  requireSms();
  await enforce(OTP_SEND, user.id);
  await sendCode(user, phone, "PHONE_VERIFICATION");
  // Le numéro visé est figé avec la demande : le code reçu ne peut pas valider un autre numéro
  await db.user.update({ where: { id: user.id }, data: { pendingPhone: phone } });
}
export async function verifyPhone(user: SessionUser, phone: string, code: string) {
  requireSms();
  const { pendingPhone } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { pendingPhone: true } });
  if (pendingPhone !== phone) throw badCode();
  await checkCode(user.id, "PHONE_VERIFICATION", code);
  try {
    await db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { phone, phoneVerifiedAt: new Date(), pendingPhone: null } });
      await approve(tx, user.id, "PHONE", `otp:${env().SMS_PROVIDER}`);
      await audit({ action: "auth.phone_verified", actorId: user.id }, tx);
    });
  } catch (e) {
    if (isUniqueViolation(e)) throw conflict("Ce numéro est déjà utilisé par un autre compte.", "This number is already used by another account.");
    throw e;
  }
  await refreshTrustScore(user.id);
}
export async function requestLoginCode(phone: string) {
  requireSms();
  if ((await hit(OTP_SEND, phone)) > OTP_SEND.max) return;
  const user = await db.user.findUnique({ where: { phone } });
  if (user?.phoneVerifiedAt && user.status === "ACTIVE") await sendCode(user, phone, "PHONE_LOGIN");
}
export async function loginWithCode(phone: string, code: string, meta: { ipHash: string; userAgent: string | null; remember?: boolean }) {
  requireSms();
  const user = await db.user.findUnique({ where: { phone } });
  if (!user?.phoneVerifiedAt || user.status === "DELETED") throw badCode();
  await checkCode(user.id, "PHONE_LOGIN", code);
  if (user.status === "SUSPENDED") throw suspended();
  await audit({ action: "auth.login_phone", actorId: user.id, ipHash: meta.ipHash });
  return { user, token: await createSession(user.id, meta.userAgent, meta.remember) };
}

/* ---------- Identité : contrôle humain uniquement ---------- */

/** Pas de pièce d'identité en version officielle tant que la conservation et le contrôle ne sont pas validés (docs/JURIDIQUE.md). */
export const identityOpen = () => !isDirectMode();
export async function submitIdentity(user: SessionUser, documentId: string) {
  if (!identityOpen()) throw notFound();
  await db.$transaction(async (tx) => {
    const open = await tx.userVerification.findFirst({ where: { userId: user.id, type: "IDENTITY", status: { in: ["PENDING", "APPROVED"] } } });
    if (open) throw conflict("Une demande est déjà en cours ou validée.", "A request is already pending or approved.");
    await assertOwnFiles(tx, [documentId], user.id, "IDENTITY_DOCUMENT");
    const v = await tx.userVerification.create({ data: { userId: user.id, type: "IDENTITY", method: "manual-review", documentId } });
    await audit({ action: "identity.submitted", actorId: user.id, targetType: "UserVerification", targetId: v.id }, tx);
  });
}
export async function reviewIdentity(admin: SessionUser, id: string, decision: "APPROVED" | "REJECTED", reason: string) {
  const v = await db.$transaction(async (tx) => {
    const { count } = await tx.userVerification.updateMany({
      where: { id, type: "IDENTITY", status: "PENDING", userId: { not: admin.id } },
      data: { status: decision, reviewedAt: new Date(), reviewedById: admin.id, rejectReason: decision === "REJECTED" ? reason : null },
    });
    if (!count) throw notFound();
    const row = await tx.userVerification.findUniqueOrThrow({ where: { id } });
    await tx.adminAction.create({ data: { adminId: admin.id, action: `identity.${decision.toLowerCase()}`, targetType: "User", targetId: row.userId, reason } });
    // Conservation minimale : l'image de la pièce est effacée dès la décision
    if (row.documentId) await tx.storedFile.update({ where: { id: row.documentId }, data: { data: null } });
    return row;
  });
  await refreshTrustScore(v.userId);
  await notify(v.userId, "ACCOUNT", "", "/profil", decision === "APPROVED"
    ? { fr: "Ta pièce d'identité a été contrôlée et acceptée.", en: "Your identity document was reviewed and accepted." }
    : { fr: "Ta pièce d'identité n'a pas été acceptée. Tu peux en envoyer une autre.", en: "Your identity document was not accepted. You can send another one." });
}

/** Archivage : les données personnelles sont effacées, l'historique financier reste (anonyme). */
export async function deleteAccount(user: SessionUser, password: string) {
  await enforce({ name: "delete-account", max: 5, windowSec: 900 }, user.id);
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(password, row.passwordHash)))
    throw new AppError(400, "BAD_PASSWORD", "Mot de passe incorrect.", "Wrong password.");
  if (row.role === "ADMIN") throw conflict("Un compte administrateur ne se supprime pas ici.", "An administrator account cannot be deleted here.");
  const open = await db.transaction.count({
    where: { OR: [{ sellerId: user.id }, { buyerId: user.id }], status: { notIn: [...CLOSED] } },
  });
  if (open) throw conflict("Termine ou annule d'abord tes transactions en cours.", "Finish or cancel your open deals first.");
  await db.$transaction(async (tx) => {
    await tx.transaction.updateMany({ where: { sellerId: user.id }, data: { payTo: null } }); // numéro et nom du compte
    await tx.transaction.updateMany({ where: { buyerId: user.id }, data: { declaredRef: null } });
    await tx.user.update({
      where: { id: user.id },
      data: {
        email: `supprime-${user.id}@invalide.local`, phone: null, phoneVerifiedAt: null, pendingPhone: null, firstName: "Compte", lastName: "supprimé",
        city: null, bio: null, passwordHash: "supprime", status: "DELETED", deletedAt: new Date(),
      },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.authToken.deleteMany({ where: { userId: user.id } });
    await tx.notification.deleteMany({ where: { userId: user.id } });
    await tx.outboxMessage.deleteMany({ where: { userId: user.id } });
    await tx.storedFile.updateMany({ where: { ownerId: user.id, purpose: "IDENTITY_DOCUMENT" }, data: { data: null } });
    await audit({ action: "account.deleted", actorId: user.id }, tx);
  });
}
