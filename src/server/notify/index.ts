import type { NotificationType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendEmail } from "./outbox";

/** Textes sans montant, téléphone, email ni adresse : une notification peut s'afficher sur un écran verrouillé. */
const TEXT: Record<NotificationType, (p: string) => { fr: [string, string]; en: [string, string] }> = {
  INVITATION_RECEIVED: (p) => ({ fr: ["Tu as reçu une invitation", `Un vendeur te propose « ${p} ».`], en: ["You have an invitation", `A seller is offering you “${p}”.`] }),
  TRANSACTION_ACCEPTED: (p) => ({ fr: ["Un acheteur a accepté", `Ta transaction « ${p} » attend maintenant le paiement.`], en: ["A buyer accepted", `Your deal “${p}” is now waiting for payment.`] }),
  PAYMENT_CONFIRMED: (p) => ({ fr: ["Paiement confirmé", `Le paiement de « ${p} » est confirmé. L'expédition est autorisée.`], en: ["Payment confirmed", `Payment for “${p}” is confirmed. The item can be shipped.`] }),
  PAYMENT_FAILED: (p) => ({ fr: ["Paiement non abouti", `Le paiement de « ${p} » n'a pas abouti. Tu peux réessayer.`], en: ["Payment did not go through", `Payment for “${p}” did not go through. You can try again.`] }),
  SHIPMENT_DECLARED: (p) => ({ fr: ["Produit expédié", `Le vendeur a expédié « ${p} ».`], en: ["Item shipped", `The seller shipped “${p}”.`] }),
  RECEIPT_CONFIRMED: (p) => ({ fr: ["Réception confirmée", `L'acheteur a bien reçu « ${p} ». Le versement est demandé.`], en: ["Receipt confirmed", `The buyer received “${p}”. The payout has been requested.`] }),
  DISPUTE_OPENED: (p) => ({ fr: ["Litige ouvert", `Un litige est ouvert pour « ${p} ». L'argent reste bloqué pendant l'examen.`], en: ["Dispute opened", `A dispute was opened for “${p}”. The money stays on hold during the review.`] }),
  DISPUTE_UPDATED: (p) => ({ fr: ["Litige mis à jour", `Il y a du nouveau dans le litige pour « ${p} ».`], en: ["Dispute updated", `There is news in the dispute for “${p}”.`] }),
  TRANSACTION_COMPLETED: (p) => ({ fr: ["Transaction terminée", `La transaction « ${p} » est terminée.`], en: ["Deal completed", `The deal “${p}” is complete.`] }),
  TRANSACTION_CANCELLED: (p) => ({ fr: ["Transaction annulée", `La transaction « ${p} » a été annulée.`], en: ["Deal cancelled", `The deal “${p}” was cancelled.`] }),
  REFUND_CONFIRMED: (p) => ({ fr: ["Remboursement confirmé", `Le remboursement de « ${p} » est confirmé.`], en: ["Refund confirmed", `The refund for “${p}” is confirmed.`] }),
  SECURITY_ALERT: (p) => ({ fr: ["Alerte de sécurité", `${p}. Ouvre l'administration pour vérifier.`], en: ["Security alert", `${p}. Open the administration to check.`] }),
  ACCOUNT: (p) => ({ fr: ["Ton compte", p], en: ["Your account", p] }),
};

/** À appeler après la validation de la transaction SQL. Un échec d'envoi ne casse jamais l'opération. */
export async function notify(userId: string | null | undefined, type: NotificationType, subject: string, link: string, raw?: { fr: string; en: string }) {
  if (!userId) return;
  try {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user || user.status === "DELETED") return;
    const key = user.locale === "EN" ? "en" : "fr";
    const [title, message] = TEXT[type](raw ? raw[key] : subject)[key];
    await db.notification.create({ data: { userId, type, title, message: message.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»"), link } });
    if (user.emailNotifications && user.emailVerifiedAt)
      await sendEmail({ userId, to: user.email, subject: `TrustDeal : ${title}`, body: message, link: env().APP_URL + link });
  } catch (e) {
    console.error("[notify]", (e as Error).message);
  }
}
