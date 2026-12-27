import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { ALL_PERMISSIONS } from "@/lib/permissions";
import { db } from "@/lib/db";
import { hashPassword } from "@/server/crypto";
import { createSession } from "@/server/session";
import * as accept from "@/app/api/v1/invitations/[token]/accept/route";
import * as files from "@/app/api/v1/files/route";
import * as pay from "@/app/api/v1/transactions/[id]/pay/route";
import * as receive from "@/app/api/v1/transactions/[id]/receive/route";
import * as sandbox from "@/app/api/v1/sandbox/payments/[id]/route";
import * as ship from "@/app/api/v1/transactions/[id]/ship/route";
import * as transactions from "@/app/api/v1/transactions/route";

export const PASSWORD = "Motdepasse-2026";
export const ORIGIN = "http://localhost:3000";
type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
export type Actor = { id: string; token: string; email: string };

/** Appelle la vraie route, avec cookie et origine comme un navigateur. */
export async function call(h: Handler, o: { as?: Actor | null; body?: unknown; raw?: BodyInit; params?: Record<string, string>; method?: string; headers?: Record<string, string>; query?: string } = {}) {
  const method = o.method ?? (o.body !== undefined || o.raw !== undefined ? "POST" : "GET");
  const headers: Record<string, string> = { origin: ORIGIN, "x-forwarded-for": `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`, ...o.headers };
  if (o.as) headers.cookie = `td_session=${o.as.token}`;
  const res = await h(new Request(`${ORIGIN}/api${o.query ?? ""}`, { method, headers, body: method === "GET" ? undefined : (o.raw ?? JSON.stringify(o.body ?? {})) }), { params: Promise.resolve(o.params) as Promise<Record<string, string>> });
  const isJson = res.headers.get("content-type")?.includes("json");
  return { status: res.status, headers: res.headers, data: isJson ? await res.json() : null, res };
}

let hash: string;
export async function makeUser(over: Record<string, unknown> = {}): Promise<Actor> {
  hash ??= await hashPassword(PASSWORD);
  const email = `test-${randomUUID()}@exemple.test`;
  const u = await db.user.create({ data: { email, passwordHash: hash, firstName: "Awa", lastName: "Fictive", termsAcceptedAt: new Date(), emailVerifiedAt: new Date(), isDemo: true, ...over } });
  return { id: u.id, email: u.email, token: await createSession(u.id, null) };
}
/** Administrateur ayant déjà confirmé son mot de passe, sauf si `confirmed` vaut false. */
export async function makeAdmin(permissions = ALL_PERMISSIONS, confirmed = true) {
  const a = await makeUser({ role: "ADMIN", permissions });
  if (confirmed) await db.session.updateMany({ where: { userId: a.id }, data: { confirmedAt: new Date() } });
  return a;
}

export const deal = (over: Record<string, unknown> = {}) => ({
  name: "Téléphone de test", description: "Produit fictif pour les tests.", category: "PHONES", priceXaf: 50_000, feePayer: "BUYER",
  sellerCity: "Yaoundé", deliveryCity: "Douala", deliveryMethod: "BUS_AGENCY", receiptConditions: "Vérifier que l'appareil s'allume.", ...over,
});
export const photo = () => sharp({ create: { width: 60, height: 40, channels: 3, background: "#1456D9" } }).jpeg().toBuffer();
export const upload = async (as: Actor, purpose: string) => (await call(files.POST, { as, raw: new Uint8Array(await photo()), query: `?purpose=${purpose}` })).data.id as string;

export async function created(over = {}) {
  const seller = await makeUser(), buyer = await makeUser();
  const r = await call(transactions.POST, { as: seller, body: deal(over) });
  if (r.status !== 201) throw new Error(JSON.stringify(r.data));
  return { seller, buyer, id: r.data.id as string, token: (r.data.inviteUrl as string).split("/t/")[1] };
}
export async function accepted(over = {}) {
  const t = await created(over);
  await call(accept.POST, { as: t.buyer, params: { token: t.token }, body: { acceptTerms: true } });
  return t;
}
export const startPay = (t: { id: string; buyer: Actor }, key: string = randomUUID(), as = t.buyer) =>
  call(pay.POST, { as, params: { id: t.id }, body: { method: "MTN_MOMO", phone: "670000000" }, headers: { "idempotency-key": key } });
export async function paid(over = {}) {
  const t = await accepted(over);
  const p = await startPay(t);
  await call(sandbox.POST, { as: t.buyer, params: { id: p.data.id }, body: { outcome: "success" } });
  return { ...t, paymentId: p.data.id as string };
}
export async function shipped(over = {}) {
  const t = await paid(over);
  await call(ship.POST, { as: t.seller, params: { id: t.id }, body: { carrier: "Agence fictive", trackingNumber: "TEST-1" } });
  return t;
}
export async function completed(over = {}) {
  const t = await shipped(over);
  await call(receive.POST, { as: t.buyer, params: { id: t.id }, body: { confirmConform: true } });
  return t;
}
export const statusOf = async (id: string) => (await db.transaction.findUniqueOrThrow({ where: { id } })).status;
