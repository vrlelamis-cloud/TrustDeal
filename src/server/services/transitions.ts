import type { TransactionStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import type { Tx } from "@/lib/db";
import { conflict } from "@/lib/errors";
import { canTransition, type Party } from "@/lib/status";

/**
 * Seul point de passage pour changer un statut.
 * Le WHERE sur le statut de départ empêche deux requêtes simultanées de faire la même transition.
 */
export async function transition(
  tx: Tx,
  a: {
    id: string; from: TransactionStatus; to: TransactionStatus; by: Party; actorId?: string | null;
    note?: string; data?: Prisma.TransactionUncheckedUpdateManyInput;
  },
) {
  const refused = () =>
    conflict("Cette action n'est plus possible : la transaction a changé d'étape. Actualise la page.",
      "This action is no longer possible: the deal has moved on. Refresh the page.", "INVALID_TRANSITION");
  if (!canTransition(a.from, a.to, a.by)) throw refused();
  const closing = a.to === "PAYOUT_CONFIRMED" || a.to === "REFUNDED" || a.to === "CANCELLED";
  const { count } = await tx.transaction.updateMany({
    where: { id: a.id, status: a.from },
    data: { status: a.to, ...(closing ? { completedAt: new Date() } : {}), ...a.data },
  });
  if (count !== 1) throw refused();
  await tx.transactionEvent.create({
    data: {
      transactionId: a.id, fromStatus: a.from, toStatus: a.to, actorId: a.actorId ?? null, note: a.note,
      actorType: a.by === "BUYER" || a.by === "SELLER" ? "USER" : a.by,
    },
  });
}
