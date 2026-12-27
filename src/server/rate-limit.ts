import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hmac } from "./crypto";

export type Limit = { name: string; max: number; windowSec: number };

/** Compteur partagé en base : fonctionne avec plusieurs instances du serveur. */
export async function hit(limit: Limit, subject: string): Promise<number> {
  const key = `${limit.name}:${hmac(subject).slice(0, 32)}`;
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart", "expiresAt")
    VALUES (${key}, 1, now() AT TIME ZONE 'utc', (now() AT TIME ZONE 'utc') + make_interval(secs => ${limit.windowSec}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."expiresAt" < (now() AT TIME ZONE 'utc') THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."expiresAt" < (now() AT TIME ZONE 'utc') THEN excluded."windowStart" ELSE "RateLimit"."windowStart" END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" < (now() AT TIME ZONE 'utc') THEN excluded."expiresAt" ELSE "RateLimit"."expiresAt" END
    RETURNING "count"`;
  return rows[0].count;
}

export const tooMany = () =>
  new AppError(429, "RATE_LIMITED", "Trop d'essais. Patiente quelques minutes puis recommence.", "Too many attempts. Wait a few minutes and try again.");

export async function enforce(limit: Limit, subject: string) {
  if ((await hit(limit, subject)) > limit.max) throw tooMany();
}

export const clearLimit = (limit: Limit, subject: string) =>
  db.rateLimit.deleteMany({ where: { key: `${limit.name}:${hmac(subject).slice(0, 32)}` } });
