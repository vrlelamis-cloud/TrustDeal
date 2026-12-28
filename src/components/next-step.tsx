import type { T } from "@/lib/i18n";
import { canMeet } from "@/lib/status";
import type { TransactionDetail } from "@/server/services/transactions";
import { AnswerPayment } from "./direct";
import { ButtonLink } from "./ui";

/** Dit à chacun, en une phrase, ce qu'il doit faire maintenant. */
export function NextStep({ d, t }: { d: TransactionDetail; t: T }) {
  if (d.payTiming) return <DirectStep d={d} t={t} />;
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
    COMPLETED: [t("Vente terminée", "Deal complete"), ""],
    PAYOUT_CONFIRMED: [t("Transaction terminée", "Deal complete"), sell ? t("Le versement est confirmé.", "The payout is confirmed.") : t("Merci d'avoir acheté avec TrustDeal.", "Thank you for buying with TrustDeal.")],
    CANCELLED: [t("Transaction annulée", "Deal cancelled"), d.cancelReason ? `${t("Motif :", "Reason:")} ${d.cancelReason}` : ""],
    REFUNDED: [t("Acheteur remboursé", "Buyer refunded"), t("La transaction est close.", "The deal is closed.")],
  };
  return <Step d={d} t={t} step={map[d.status]} />;
}

type StepText = [title: string, text: string, action?: React.ReactNode];
/** Paiement direct : personne ne garde l'argent, donc chaque phrase dit quand payer et quoi vérifier. */
function DirectStep({ d, t }: { d: TransactionDetail; t: T }) {
  const sell = d.role === "SELLER", u = `/transactions/${d.id}`, early = d.payTiming === "BEFORE_SHIPPING", hand = d.deliveryMethod === "HAND_DELIVERY", dispute = d.disputes[0];
  const ghost = "border-primary-strong";
  const check = <ButtonLink key="a" href={`${u}/reception`}>{early ? t("J'ai reçu le produit", "I received the item") : t("J'ai vérifié et payé", "I checked and paid")}</ButtonLink>;
  const problem = <ButtonLink key="p" variant="ghost" href={`${u}/litige`} className={ghost}>{t("Il y a un problème", "There is a problem")}</ButtonLink>;
  const ship = <ButtonLink key="a" href={`${u}/livraison`}>{t("Déclarer l'envoi", "Declare the shipment")}</ButtonLink>;
  const answer = <div className="grid gap-3"><AnswerPayment id={d.id} early={early} />{!early && problem}</div>;
  const map: Partial<Record<typeof d.status, StepText>> = {
    AWAITING_BUYER: [t("Envoie le lien à ton acheteur", "Send the link to your buyer"), ""],
    AWAITING_PAYMENT: sell ? [t("L'acheteur doit te payer", "The buyer must pay you"), t("N'envoie rien avant d'avoir vu l'argent sur ton compte.", "Send nothing before you see the money in your account.")]
      : [t("Paie le vendeur", "Pay the seller"), t("L'argent va directement chez lui. TrustDeal ne pourra pas te le rendre.", "The money goes straight to them. TrustDeal will not be able to return it."), <ButtonLink key="a" href={`${u}/payer`}>{t("Voir où payer", "See where to pay")}</ButtonLink>],
    PAYMENT_PROCESSING: sell ? [t("As-tu reçu l'argent ?", "Did you get the money?"), t("L'acheteur dit t'avoir payé.", "The buyer says they paid you."), answer] : [t("Le vendeur vérifie son compte", "The seller is checking their account"), t("Il doit confirmer avant d'envoyer le produit.", "They must confirm before sending the item."), problem],
    SHIPMENT_AUTHORIZED: sell ? (hand ? [t("Remets le produit", "Hand over the item"), early ? t("Tu as confirmé le paiement.", "You confirmed the payment.") : t("L'acheteur vérifie, puis te paie sur place.", "The buyer checks, then pays you on the spot.")] : [t("Envoie le produit", "Send the item"), early ? t("Garde le reçu du transporteur.", "Keep the carrier's receipt.") : t("L'acheteur paiera à la réception.", "The buyer will pay on arrival."), ship])
      : hand ? [t("Retrouve le vendeur", "Meet the seller"), early ? t("Vérifie le produit avant de confirmer.", "Check the item before confirming.") : t("Ne paie rien avant d'avoir vérifié le produit.", "Pay nothing before checking the item."), check] : [t("Le vendeur prépare l'envoi", "The seller is preparing the shipment"), early ? t("Tu seras prévenu dès l'envoi.", "You will be told once it ships.") : t("Ne paie rien avant d'avoir le produit.", "Pay nothing before you have the item.")],
    SHIPPED: sell ? [t("L'acheteur attend le produit", "The buyer is waiting for the item"), early ? t("Il confirmera la réception.", "They will confirm delivery.") : t("Il paie après l'avoir vérifié.", "They pay after checking it.")] : [early ? t("Vérifie le produit à l'arrivée", "Check the item on arrival") : t("Vérifie d'abord, paie ensuite", "Check first, then pay"), t("Ne confirme qu'avec le produit en main.", "Only confirm with the item in hand."), check],
    RECEIVED: sell ? [t("As-tu reçu l'argent ?", "Did you get the money?"), t("L'acheteur dit avoir vérifié et payé.", "The buyer says they checked and paid."), answer] : [t("Le vendeur doit confirmer", "The seller must confirm"), t("Sans réponse, la vente se termine seule au bout de 7 jours.", "With no answer, the deal closes by itself after 7 days.")],
    DISPUTED: [t("Problème en cours d'examen", "Problem under review"), t("Ne paie rien et n'envoie rien. L'équipe donne un avis, mais ne peut pas rendre l'argent.", "Do not pay or send anything. The team gives an opinion but cannot return money."), dispute && <ButtonLink key="a" href={`/litiges/${dispute.id}`}>{t("Ouvrir le dossier", "Open the case")}</ButtonLink>],
    COMPLETED: [t("Vente terminée", "Deal complete"), sell || !d.review ? t("Merci d'avoir utilisé TrustDeal.", "Thank you for using TrustDeal.") : t("Ton avis est enregistré.", "Your review is saved.")],
    CANCELLED: [t("Vente annulée", "Deal cancelled"), d.cancelReason ? `${t("Motif :", "Reason:")} ${d.cancelReason}` : ""],
  };
  const step = map[d.status];
  return step ? <Step d={d} t={t} step={step} /> : null;
}

function Step({ d, t, step: [title, text, action] }: { d: TransactionDetail; t: T; step: StepText }) {
  const u = `/transactions/${d.id}`, meet = d.deliveryMethod === "HAND_DELIVERY" && canMeet(d.status);
  return (
    <section className="rounded-sheet bg-primary-soft p-4 sm:p-5">
      <h2 className="text-xl">{title}</h2>{text && <p className="mt-1">{text}</p>}
      {action && <div className="mt-3 grid sm:mt-4">{action}</div>}
      {meet && <div className="mt-4 border-t border-primary-strong/25 pt-4"><p className="font-semibold">{t("Vous vous voyez pour l'échange ?", "Meeting for the handover?")}</p><p className="mt-0.5">{t("Mettez vos téléphones côte à côte : le sceau se reforme si c'est la bonne personne.", "Put your phones side by side: the seal comes together if it is the right person.")}</p><ButtonLink variant="ghost" href={`${u}/rencontre`} className="mt-3 w-full border-primary-strong">{t("Ouvrir la rencontre", "Open meeting mode")}</ButtonLink></div>}
    </section>
  );
}
