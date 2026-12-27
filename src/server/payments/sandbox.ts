import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { hmac, randomToken, safeEqual } from "../crypto";
import type { Operation, PaymentProvider } from "./provider";

/**
 * FAUX prestataire. Aucun argent réel ne circule.
 * Il a son propre registre (SandboxOperation) et signe ses webhooks comme le ferait un vrai :
 * le reste de l'application suit donc exactement le même chemin qu'en production.
 */
const toOp = (o: { ref: string; status: string; amountXaf: number; failureReason: string | null }): Operation => ({
  providerRef: o.ref, status: o.status as Operation["status"], amountXaf: o.amountXaf, currency: "XAF", failureReason: o.failureReason,
});
const TOLERANCE_SEC = 300;

export const signSandbox = (raw: string, timestamp: string) => hmac(`${timestamp}.${raw}`, env().PAYMENT_WEBHOOK_SECRET);

export const sandboxProvider: PaymentProvider = {
  name: "sandbox",
  isSandbox: true,
  async initiate({ kind, idempotencyKey, amountXaf }) {
    // Encaissement : attend le choix du testeur. Versement et remboursement : acceptés immédiatement.
    const op = await db.sandboxOperation.upsert({
      where: { idempotencyKey },
      update: {},
      create: { ref: `SBX-${randomToken(12)}`, idempotencyKey, kind, amountXaf, status: kind === "COLLECTION" ? "PROCESSING" : "CONFIRMED" },
    });
    return toOp(op);
  },
  async getOperation(ref) {
    return toOp(await db.sandboxOperation.findUniqueOrThrow({ where: { ref } }));
  },
  async findByIdempotencyKey(idempotencyKey) {
    const op = await db.sandboxOperation.findUnique({ where: { idempotencyKey } });
    return op && toOp(op);
  },
  verifyWebhook(raw, headers) {
    const bad = () => new AppError(401, "BAD_SIGNATURE", "Signature de webhook invalide.", "Invalid webhook signature.");
    const ts = headers.get("x-sandbox-timestamp") ?? "", sig = headers.get("x-sandbox-signature") ?? "";
    if (!/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > TOLERANCE_SEC) throw bad();
    if (!safeEqual(sig, signSandbox(raw, ts))) throw bad();
    const b = JSON.parse(raw) as { id?: string; ref?: string; type?: string };
    if (!b.id || !b.ref || !b.type) throw bad();
    return { eventId: b.id, providerRef: b.ref, type: b.type };
  },
};

/** Le testeur décide de l'issue. Renvoie le webhook signé que le faux prestataire émet. */
export async function settleSandbox(ref: string, outcome: "success" | "failure") {
  const status = outcome === "success" ? "CONFIRMED" : "FAILED";
  await db.sandboxOperation.updateMany({
    where: { ref, status: "PROCESSING" },
    data: { status, failureReason: outcome === "failure" ? "Échec simulé par le testeur" : null },
  });
  const raw = JSON.stringify({ id: `evt_${randomToken(12)}`, ref, type: `collection.${outcome}` });
  const ts = String(Math.floor(Date.now() / 1000));
  return { raw, headers: new Headers({ "x-sandbox-timestamp": ts, "x-sandbox-signature": signSandbox(raw, ts) }) };
}
