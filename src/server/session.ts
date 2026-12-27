import type { AdminPermission, Locale, Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { randomToken, sha256 } from "./crypto";

const DAYS = 14;
/** « Rester connecté » décoché : session de 12 heures, cookie effacé avec le navigateur. */
const SHORT_HOURS = 12;
export type SessionUser = {
  id: string; email: string; firstName: string; lastName: string; role: Role; permissions: AdminPermission[];
  locale: Locale; emailVerifiedAt: Date | null; phone: string | null; phoneVerifiedAt: Date | null;
  city: string | null; bio: string | null; emailNotifications: boolean; createdAt: Date; sessionId: string; confirmedAt: Date | null;
};

const secure = () => env().APP_URL.startsWith("https://");
export const cookieName = () => (secure() ? "__Host-td_session" : "td_session");

/** Jeton opaque de 256 bits ; seule son empreinte est en base. */
export async function createSession(userId: string, userAgent: string | null, remember = true): Promise<string> {
  const token = randomToken(32);
  await db.session.create({
    data: { userId, tokenHash: sha256(token), userAgent: userAgent?.slice(0, 200), expiresAt: new Date(Date.now() + (remember ? DAYS * 864e5 : SHORT_HOURS * 36e5)) },
  });
  return token;
}

export async function readSession(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token || token.length > 100) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || s.user.status !== "ACTIVE") return null;
  if (Date.now() - s.lastSeenAt.getTime() > 36e5)
    await db.session.updateMany({ where: { id: s.id }, data: { lastSeenAt: new Date() } });
  const u = s.user;
  return {
    id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role, permissions: u.permissions,
    locale: u.locale, emailVerifiedAt: u.emailVerifiedAt, phone: u.phone, phoneVerifiedAt: u.phoneVerifiedAt,
    city: u.city, bio: u.bio, emailNotifications: u.emailNotifications, createdAt: u.createdAt, sessionId: s.id, confirmedAt: s.confirmedAt,
  };
}

export const sessionCookie = (token: string, remember = true) =>
  `${cookieName()}=${token}; Path=/; HttpOnly; SameSite=Lax${remember ? `; Max-Age=${DAYS * 86400}` : ""}${secure() ? "; Secure" : ""}`;
export const clearCookie = () =>
  `${cookieName()}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure() ? "; Secure" : ""}`;
