import { publicApi } from "@/server/api";
import { env } from "@/lib/env";
import { notFound } from "@/lib/errors";
import { safeEqual } from "@/server/crypto";
import { maintenance } from "@/server/services/misc";

export const POST = publicApi({ csrf: false }, async ({ req }) => {
  const secret = env().CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("x-cron-secret") ?? "", secret)) throw notFound();
  return maintenance();
});
