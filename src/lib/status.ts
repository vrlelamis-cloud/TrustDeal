import type { TransactionStatus as S } from "@/generated/prisma/enums";

export type Party = "SELLER" | "BUYER" | "ADMIN" | "SYSTEM" | "PROVIDER";

/**
 * Seule source de vérité des transitions. Tout ce qui n'est pas listé est interdit.
 * Remarque : seul PROVIDER peut confirmer un paiement, un versement ou un remboursement.
 */
export const TRANSITIONS: Record<S, Partial<Record<S, readonly Party[]>>> = {
  AWAITING_BUYER: { AWAITING_PAYMENT: ["BUYER"], CANCELLED: ["SELLER"] },
  AWAITING_PAYMENT: { PAYMENT_PROCESSING: ["BUYER"], CANCELLED: ["BUYER", "SELLER"] },
  PAYMENT_PROCESSING: { PAYMENT_CONFIRMED: ["PROVIDER"], AWAITING_PAYMENT: ["PROVIDER"] },
  PAYMENT_CONFIRMED: { SHIPMENT_AUTHORIZED: ["SYSTEM"] },
  SHIPMENT_AUTHORIZED: { SHIPPED: ["SELLER"], DISPUTED: ["BUYER", "SELLER"] },
  SHIPPED: { RECEIVED: ["BUYER"], DISPUTED: ["BUYER", "SELLER"] },
  RECEIVED: { PAYOUT_CONFIRMED: ["PROVIDER"] },
  DISPUTED: {
    SHIPMENT_AUTHORIZED: ["ADMIN"],
    SHIPPED: ["ADMIN"],
    PAYOUT_CONFIRMED: ["PROVIDER"],
    REFUNDED: ["PROVIDER"],
  },
  PAYOUT_CONFIRMED: {},
  CANCELLED: {},
  REFUNDED: {},
};

export const canTransition = (from: S, to: S, by: Party) => TRANSITIONS[from][to]?.includes(by) ?? false;

export const CLOSED: readonly S[] = ["PAYOUT_CONFIRMED", "CANCELLED", "REFUNDED"];
export const IN_PROGRESS: readonly S[] = [
  "AWAITING_BUYER", "AWAITING_PAYMENT", "PAYMENT_PROCESSING", "PAYMENT_CONFIRMED",
  "SHIPMENT_AUTHORIZED", "SHIPPED", "RECEIVED", "DISPUTED",
];
/** Statuts où l'argent est détenu par le prestataire de paiement. */
export const FUNDS_HELD: readonly S[] = ["PAYMENT_CONFIRMED", "SHIPMENT_AUTHORIZED", "SHIPPED", "RECEIVED", "DISPUTED"];

/** Rencontre en personne : le paiement est gardé et le produit n'est pas encore reçu. */
export const canMeet = (s: S) => s === "SHIPMENT_AUTHORIZED" || s === "SHIPPED";
