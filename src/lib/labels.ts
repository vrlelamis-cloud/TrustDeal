import type {
  DeliveryMethod, DirectMethod, DisputeOutcome, DisputeReason, DisputeStatus, FeePayer, PaymentKind, PaymentMethod,
  PaymentStatus, PayTiming, ProductCategory, ReportReason, ReportStatus, TransactionStatus,
} from "@/generated/prisma/enums";
import type { Lang } from "./i18n";

type L<K extends string> = Record<K, readonly [fr: string, en: string]>;
export const pick = (p: readonly [string, string], lang: Lang) => (lang === "en" ? p[1] : p[0]);

export const STATUS: L<TransactionStatus> = {
  AWAITING_BUYER: ["En attente de l'acheteur", "Waiting for the buyer"],
  AWAITING_PAYMENT: ["En attente de paiement", "Awaiting payment"],
  PAYMENT_PROCESSING: ["Paiement en cours", "Payment in progress"],
  PAYMENT_CONFIRMED: ["Paiement confirmé", "Payment confirmed"],
  SHIPMENT_AUTHORIZED: ["Expédition autorisée", "Ready to ship"],
  SHIPPED: ["Produit expédié", "Shipped"],
  RECEIVED: ["Produit reçu", "Received"],
  DISPUTED: ["Litige ouvert", "Dispute open"],
  PAYOUT_CONFIRMED: ["Versement confirmé", "Seller paid"],
  COMPLETED: ["Vente terminée", "Deal complete"],
  CANCELLED: ["Annulé", "Cancelled"],
  REFUNDED: ["Remboursé", "Refunded"],
};
/** Paiement direct : mêmes étapes, autres mots, car personne ne garde l'argent. */
const DIRECT_STATUS: Partial<L<TransactionStatus>> = {
  AWAITING_PAYMENT: ["Paiement attendu", "Payment expected"],
  PAYMENT_PROCESSING: ["Paiement à confirmer", "Payment to confirm"],
  SHIPMENT_AUTHORIZED: ["Au vendeur de livrer", "Seller to deliver"],
  SHIPPED: ["Produit en route", "On its way"],
  RECEIVED: ["Argent à confirmer", "Money to confirm"],
  DISPUTED: ["Problème signalé", "Problem reported"],
};
export const statusLabel = (s: TransactionStatus, direct: boolean, lang: Lang) => pick((direct && DIRECT_STATUS[s]) || STATUS[s], lang);
/** La couleur dit à qui c'est le tour : bleu l'acheteur, vert le vendeur, ambre une attente, rouge un blocage, gris personne. */
export const STATUS_TONE: Record<TransactionStatus, "blue" | "green" | "red" | "amber" | "grey"> = {
  AWAITING_BUYER: "grey", AWAITING_PAYMENT: "blue", PAYMENT_PROCESSING: "amber", PAYMENT_CONFIRMED: "green",
  SHIPMENT_AUTHORIZED: "green", SHIPPED: "blue", RECEIVED: "amber", DISPUTED: "red",
  PAYOUT_CONFIRMED: "green", COMPLETED: "green", CANCELLED: "grey", REFUNDED: "grey",
};
export const CATEGORY: L<ProductCategory> = {
  PHONES: ["Téléphones", "Phones"],
  COMPUTERS: ["Ordinateurs", "Computers"],
  ELECTRONICS: ["Électronique", "Electronics"],
  FASHION: ["Mode", "Fashion"],
  APPLIANCES: ["Électroménager", "Home appliances"],
  FURNITURE: ["Mobilier", "Furniture"],
  OTHER: ["Autres", "Other"],
};
export const DELIVERY: L<DeliveryMethod> = {
  HAND_DELIVERY: ["Remise en main propre", "Hand delivery"],
  BUS_AGENCY: ["Agence de voyage (colis)", "Bus agency parcel"],
  COURIER: ["Livreur ou coursier", "Courier"],
  PICKUP_POINT: ["Point de retrait", "Pickup point"],
};
export const FEE_PAYER: L<FeePayer> = {
  BUYER: ["L'acheteur", "The buyer"],
  SELLER: ["Le vendeur", "The seller"],
  SPLIT: ["Moitié-moitié", "Half each"],
};
export const METHOD: L<PaymentMethod> = {
  MTN_MOMO: ["MTN Mobile Money", "MTN Mobile Money"],
  ORANGE_MONEY: ["Orange Money", "Orange Money"],
};
export const PAY_TIMING: L<PayTiming> = {
  ON_DELIVERY: ["À la remise, après vérification", "On handover, after checking"],
  BEFORE_SHIPPING: ["Avant l'envoi", "Before shipping"],
};
export const DIRECT_METHOD: L<DirectMethod> = {
  MTN_MOMO: ["MTN Mobile Money", "MTN Mobile Money"],
  ORANGE_MONEY: ["Orange Money", "Orange Money"],
  CASH: ["Espèces", "Cash"],
  OTHER: ["Autre moyen", "Other"],
};
export const PAYMENT_KIND: L<PaymentKind> = {
  COLLECTION: ["Paiement de l'acheteur", "Buyer payment"],
  PAYOUT: ["Versement au vendeur", "Seller payout"],
  REFUND: ["Remboursement", "Refund"],
};
export const PAYMENT_STATUS: L<PaymentStatus> = {
  CREATED: ["Créé", "Created"],
  PROCESSING: ["En cours", "In progress"],
  CONFIRMED: ["Confirmé", "Confirmed"],
  FAILED: ["Échoué", "Failed"],
};
export const REASON: L<DisputeReason> = {
  NOT_RECEIVED: ["Produit non reçu", "Item not received"],
  NOT_AS_DESCRIBED: ["Produit non conforme", "Item not as described"],
  DAMAGED: ["Produit endommagé", "Item damaged"],
  DELIVERY_DISAGREEMENT: ["Désaccord sur la livraison", "Delivery disagreement"],
  OTHER: ["Autre problème", "Other problem"],
};
export const DISPUTE_STATUS: L<DisputeStatus> = {
  OPEN: ["Ouvert", "Open"],
  UNDER_REVIEW: ["En cours d'examen", "Under review"],
  INFO_REQUIRED: ["Informations complémentaires requises", "More information needed"],
  RESOLVED: ["Résolu", "Resolved"],
  CLOSED: ["Fermé", "Closed"],
};
export const OUTCOME: L<DisputeOutcome> = {
  REFUND_BUYER: ["Rembourser l'acheteur", "Refund the buyer"],
  RELEASE_SELLER: ["Verser au vendeur", "Pay the seller"],
  RESUME_TRANSACTION: ["Reprendre la transaction", "Resume the transaction"],
  CANCEL_DEAL: ["Annuler la vente", "Cancel the deal"],
  COMPLETE_DEAL: ["Considérer la vente comme terminée", "Treat the deal as complete"],
};
export const REPORT_REASON: L<ReportReason> = {
  SUSPECTED_FRAUD: ["Arnaque présumée", "Suspected scam"],
  PROHIBITED_PRODUCT: ["Produit interdit", "Prohibited item"],
  ABUSIVE_BEHAVIOUR: ["Comportement abusif", "Abusive behaviour"],
  TRUSTSCORE_CORRECTION: ["Erreur dans mon TrustScore", "Mistake in my TrustScore"],
  OTHER: ["Autre", "Other"],
};
export const REPORT_STATUS: L<ReportStatus> = {
  OPEN: ["À traiter", "To review"],
  REVIEWED: ["Traité", "Handled"],
  DISMISSED: ["Classé sans suite", "Dismissed"],
};
