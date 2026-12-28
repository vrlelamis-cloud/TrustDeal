import type { T } from "@/lib/i18n";
import { canMeet } from "@/lib/status";
import type { TransactionDetail } from "@/server/services/transactions";
import { ButtonLink } from "./ui";

/** Dit à chacun, en une phrase, ce qu'il doit faire maintenant. */
export function NextStep({ d, t }: { d: TransactionDetail; t: T }) {
  const sell = d.role === "SELLER", u = `/transactions/${d.id}`;
  const pay = d.payments.find((p) => p.kind === "COLLECTION");
  const dispute = d.disputes[0];
  const map: Record<typeof d.status, [string, string, React.ReactNode?]> = {
    AWAITING_BUYER: [t("Envoie le lien à ton acheteur", "Send the link to your buyer"), t("Il doit accepter les conditions avant de payer.", "They must accept the terms before paying.")],
    AWAITING_PAYMENT: sell ? [t("L'acheteur doit payer", "The buyer must pay"), t("N'expédie rien avant la confirmation du paiement.", "Do not ship anything before payment is confirmed.")]
      : [t("À toi de payer", "Your turn to pay"), t("Le partenaire garde l'argent jusqu'à la réception.", "The partner holds the money until delivery."), <ButtonLink key="a" href={`${u}/payer`}>{t("Passer au paiement", "Go to payment")}</ButtonLink>],
    PAYMENT_PROCESSING: sell ? [t("Paiement en vérification", "Payment being checked"), t("N'expédie rien pour le moment.", "Do not ship anything yet.")]
      : [t("Paiement en vérification", "Payment being checked"), t("Le serveur attend la réponse du partenaire.", "The server is waiting for the partner's answer."), pay && <ButtonLink key="a" href={`${u}/paiement/${pay.id}`}>{t("Voir le paiement", "View payment")}</ButtonLink>],
    PAYMENT_CONFIRMED: [t("Paiement confirmé", "Payment confirmed"), t("L'expédition va être autorisée.", "Shipping will be authorised.")],
    SHIPMENT_AUTHORIZED: sell ? [t("Expédie le produit", "Ship the item"), t("Le paiement est confirmé. Garde le reçu du transporteur.", "Payment is confirmed. Keep the carrier's receipt."), <ButtonLink key="a" href={`${u}/livraison`}>{t("Déclarer l'expédition", "Declare shipment")}</ButtonLink>]
      : [t("Le vendeur prépare l'envoi", "The seller is preparing the shipment"), t("Tu seras prévenu dès l'expédition.", "You will be told as soon as it ships.")],
    SHIPPED: sell ? [t("L'acheteur doit confirmer la réception", "The buyer must confirm delivery"), t("Tu seras payé après sa confirmation.", "You will be paid after they confirm."), <ButtonLink key="a" variant="ghost" href={`${u}/livraison`} className="border-primary-strong">{t("Suivre la livraison", "Track delivery")}</ButtonLink>]
      : [t("Vérifie le produit à l'arrivée", "Check the item on arrival"), t("Ne confirme qu'avec le produit en main.", "Only confirm with the item in hand."), <span key="a" className="grid gap-3"><ButtonLink href={`${u}/reception`}>{t("J'ai reçu le produit", "I received the item")}</ButtonLink><ButtonLink variant="ghost" href={`${u}/livraison`} className="border-primary-strong">{t("Suivre la livraison", "Track delivery")}</ButtonLink></span>],
    RECEIVED: [t("Réception confirmée", "Delivery confirmed"), t("Le partenaire de paiement traite le versement au vendeur.", "The payment partner is processing the payout to the seller.")],
    DISPUTED: [dispute?.status === "RESOLVED" ? t("Décision prise", "Decision made") : t("Litige en cours", "Dispute in progress"), dispute?.status === "RESOLVED" ? t("Le partenaire de paiement traite l'opération décidée.", "The payment partner is processing the decided operation.") : t("Personne ne peut toucher à l'argent avant la décision.", "Nobody can touch the money before the decision."), dispute && <ButtonLink key="a" href={`/litiges/${dispute.id}`}>{t("Ouvrir le litige", "Open the dispute")}</ButtonLink>],
    PAYOUT_CONFIRMED: [t("Transaction terminée", "Deal complete"), sell ? t("Le versement est confirmé.", "The payout is confirmed.") : t("Merci d'avoir acheté avec TrustDeal.", "Thank you for buying with TrustDeal.")],
    CANCELLED: [t("Transaction annulée", "Deal cancelled"), d.cancelReason ? `${t("Motif :", "Reason:")} ${d.cancelReason}` : ""],
    REFUNDED: [t("Acheteur remboursé", "Buyer refunded"), t("La transaction est close.", "The deal is closed.")],
  };
  const [title, text, action] = map[d.status];
  const meet = d.deliveryMethod === "HAND_DELIVERY" && canMeet(d.status);
  return (
    <section className="rounded-sheet bg-primary-soft p-4 sm:p-5">
      <h2 className="text-xl">{title}</h2>{text && <p className="mt-1">{text}</p>}
      {action && <div className="mt-3 grid sm:mt-4">{action}</div>}
      {meet && <div className="mt-4 border-t border-primary-strong/25 pt-4"><p className="font-semibold">{t("Vous vous voyez pour l'échange ?", "Meeting for the handover?")}</p><p className="mt-0.5">{t("Mettez vos téléphones côte à côte : le sceau se reforme si c'est la bonne personne.", "Put your phones side by side: the seal comes together if it is the right person.")}</p><ButtonLink variant="ghost" href={`${u}/rencontre`} className="mt-3 w-full border-primary-strong">{t("Ouvrir la rencontre", "Open meeting mode")}</ButtonLink></div>}
    </section>
  );
}
