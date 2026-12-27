import { createHash, createHmac, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

const N = 2 ** 15, r = 8, p = 3, KEYLEN = 32;
const scrypt = (pw: string, salt: Buffer, n: number, rr: number, pp: number) =>
  new Promise<Buffer>((ok, ko) =>
    scryptCb(pw.normalize("NFKC"), salt, KEYLEN, { N: n, r: rr, p: pp, maxmem: 128 * n * rr * 2 }, (e, k) => (e ? ko(e) : ok(k))));

/** Module natif, absent de Cloudflare Workers : là-bas, scrypt prend le relais. */
const argon = () => import("@node-rs/argon2").catch(() => null);
const ARGON = { memoryCost: 19_456, timeCost: 2, parallelism: 1 }; // recommandation OWASP ; Argon2id est l'algorithme par défaut

/** Argon2id, sel unique par mot de passe. */
export async function hashPassword(pw: string): Promise<string> {
  const a = await argon();
  return a ? a.hash(pw.normalize("NFKC"), ARGON) : hashScrypt(pw);
}
/** Ancien format à remplacer dès que la personne se connecte. */
export const needsRehash = (stored: string) => !stored.startsWith("$argon2id$");
export async function hashScrypt(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, N, r, p);
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}
export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  if (stored.startsWith("$argon2")) return (await argon())?.verify(stored, pw.normalize("NFKC")).catch(() => false) ?? false;
  const [algo, n, rr, pp, salt, key] = stored.split("$");
  if (algo !== "scrypt" || !key) return false;
  const expected = Buffer.from(key, "base64url");
  const actual = await scrypt(pw, Buffer.from(salt, "base64url"), Number(n), Number(rr), Number(pp));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
let dummy: Promise<string> | undefined;
/** Même temps de calcul quand le compte n'existe pas. */
export const fakeVerify = async (pw: string) => {
  await verifyPassword(pw, await (dummy ??= hashPassword("compte-inexistant")));
};

export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const hmac = (s: string, key = env().APP_SECRET) => createHmac("sha256", key).update(s).digest("hex");
export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(sha256(a)), y = Buffer.from(sha256(b));
  return timingSafeEqual(x, y);
};
export const otpCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; // sans 0/O, 1/I/L, U
export const reference = (prefix: string) =>
  `${prefix}-${Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
