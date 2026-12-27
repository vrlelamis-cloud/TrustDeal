import { userApi } from "@/server/api";
import { z } from "zod";
import { FeePayer } from "@/generated/prisma/enums";
import { computeBreakdown, MAX_DELIVERY_FEE_XAF, MAX_PRICE_XAF, MIN_PRICE_XAF } from "@/lib/money";
import { getSettings } from "@/server/settings";

const body = z.object({
  priceXaf: z.number().int().min(MIN_PRICE_XAF).max(MAX_PRICE_XAF),
  deliveryFeeXaf: z.number().int().min(0).max(MAX_DELIVERY_FEE_XAF).default(0),
  feePayer: z.enum(FeePayer),
});
/** Simulation des frais, utile aux futures applications mobiles. */
export const POST = userApi({ body }, async ({ body }) => computeBreakdown({ ...body, commissionBps: (await getSettings()).commissionBps }));
