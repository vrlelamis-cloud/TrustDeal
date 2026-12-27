import { userApi } from "@/server/api";
import { paySchema } from "@/lib/validation";
import { startPayment } from "@/server/services/payments";

/** En-tête obligatoire : Idempotency-Key (16 à 80 caractères). */
export const POST = userApi({ body: paySchema, limit: { name: "pay", max: 20, windowSec: 900, by: "user" } }, async ({ user, params, body, req }) => {
  const p = await startPayment(user, params.id, body, req.headers.get("idempotency-key") ?? "");
  return { id: p.id, status: p.status, amountXaf: p.amountXaf, isSandbox: p.isSandbox };
});
