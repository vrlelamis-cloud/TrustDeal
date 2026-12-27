import type { T } from "@/lib/i18n";
import type { TransactionDetail } from "@/server/services/transactions";
import { ButtonLink, Card } from "./ui";

/** Dit à chacun, en une phrase, ce qu'il doit faire maintenant. */
export function NextStep({ d, t }: { d: TransactionDetail; t: T }) {
  const sell = d.role === "SELLER", u = `/transactions/${d.id}`;
  const pay = d.payments.find((p) => p.kind === "COLLECTION");
  const dispute = d.disputes[0];
  const map: Record<typeof d.status, [string, string, React.ReactNode?]> = {
    AWAITING_BUYER: [t("Envoie le lien à ton acheteur", "Send the link to your buyer"), t("Il doit accepter les conditions avant de payer.", "They must accept the terms before paying.")],
    AWAITING_PAYMENT: sell ? [t("L'acheteur doit payer", "The buyer must pay"), t("N'expédie rien avant la confirmation du paiement.", "Do not ship anything before payment is confirmed.")]
      : [t("À toi de payer", "Your turn to pay"), t("L'argent sera gardé par le partenaire jusqu'à la réception.", "The partner will hold the money until delivery."), <ButtonLink key="a" href={`${u}/payer`}>{t("Passer au paiement", "Go to payment")}</ButtonLink>],
    PAYMENT_PROCESSING: sell ? [t("Paiement en vérification", "Payment being checked"), t("N'expédie rien pour le moment.", "Do not ship anything yet.")]
      : [t("Paiement en vérification", "Payment being checked"), t("Le serveur attend la réponse du partenaire.", "The server is waiting for the partner's answer."), pay && <ButtonLink key="a" href={`${u}/paiement/${pay.id}`}>{t("Voir le paiement", "View payment")}</ButtonLink>],
    PAYMENT_CONFIRMED: [t("Paiement confirmé", "Payment confirmed"), t("L'expédition va être autorisée.", "Shipping will be authorised.")],
    SHIPMENT_AUTHORIZED: sell ? [t("Expédie le produit", "Ship the item"), t("Le paiement est confirmé. Garde le reçu du transporteur.", "Payment is confirmed. Keep the carrier's receipt."), <ButtonLink key="a" href={`${u}/livraison`}>{t("Déclarer l'expédition", "Declare shipment")}</ButtonLink>]
      : [t("Le vendeur prépare l'envoi", "The seller is preparing the shipment"), t("Tu seras prévenu dès l'expédition.", "You will be told as soon as it ships.")],
    SHIPPED: sell ? [t("L'acheteur doit confirmer la réception", "The buyer must confirm delivery"), t("Tu seras payé après sa confirmation.", "You will be paid after they confirm."), <ButtonLink key="a" variant="secondary" href={`${u}/livraison`}>{t("Suivre la livraison", "Track delivery")}</ButtonLink>]
      : [t("Vérifie le produit à l'arrivée", "Check the item on arrival"), t("Ne confirme qu'avec le produit en main.", "Only confirm with the item in hand."), <span key="a" className="grid gap-3"><ButtonLink href={`${u}/reception`}>{t("J'ai reçu le produit", "I received the item")}</ButtonLink><ButtonLink variant="secondary" href={`${u}/livraison`}>{t("Suivre la livraison", "Track delivery")}</ButtonLink></span>],
    RECEIVED: [t("Réception confirmée", "Delivery confirmed"), t("Le partenaire de paiement traite le versement au vendeur.", "The payment partner is processing the payout to the seller.")],
    DISPUTED: [dispute?.status === "RESOLVED" ? t("Décision prise", "Decision made") : t("Litige en cours", "Dispute in progress"), dispute?.status === "RESOLVED" ? t("Le partenaire de paiement traite l'opération décidée.", "The payment partner is processing the decided operation.") : t("Personne ne peut toucher à l'argent avant la décision.", "Nobody can touch the money before the decision."), dispute && <ButtonLink key="a" href={`/litiges/${dispute.id}`}>{t("Ouvrir le litige", "Open the dispute")}</ButtonLink>],
    PAYOUT_CONFIRMED: [t("Transaction terminée", "Deal complete"), sell ? t("Le versement est confirmé.", "The payout is confirmed.") : t("Merci d'avoir acheté avec TrustDeal.", "Thank you for buying with TrustDeal.")],
    CANCELLED: [t("Transaction annulée", "Deal cancelled"), d.cancelReason ? `${t("Motif :", "Reason:")} ${d.cancelReason}` : ""],
    REFUNDED: [t("Acheteur remboursé", "Buyer refunded"), t("La transaction est close.", "The deal is closed.")],
  };
  const [title, text, action] = map[d.status];
  return <Card className="border-2 border-primary"><h2 className="text-xl">{title}</h2>{text && <p className="mt-1 text-soft">{text}</p>}{action && <div className="mt-4 grid">{action}</div>}</Card>;
}
