import type { PayTiming, TransactionStatus as S } from "@/generated/prisma/enums";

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
  COMPLETED: {},
  CANCELLED: {},
  REFUNDED: {},
};

const BOTH = ["BUYER", "SELLER"] as const, TEAM = ["ADMIN"] as const;
/**
 * Paiement direct : l'argent va de l'acheteur au vendeur, hors de TrustDeal.
 * Chacun déclare ce qu'il a fait ; aucun statut « gardé », « versé » ou « remboursé » n'existe ici.
 */
export const DIRECT: Record<PayTiming, Partial<Record<S, Partial<Record<S, readonly Party[]>>>>> = {
  // L'acheteur paie après avoir vérifié le produit : le choix conseillé
  ON_DELIVERY: {
    AWAITING_BUYER: { SHIPMENT_AUTHORIZED: ["BUYER"], CANCELLED: ["SELLER"] },
    SHIPMENT_AUTHORIZED: { SHIPPED: ["SELLER"], RECEIVED: ["BUYER"], CANCELLED: BOTH, DISPUTED: BOTH },
    SHIPPED: { RECEIVED: ["BUYER"], CANCELLED: ["BUYER"], DISPUTED: BOTH },
    RECEIVED: { COMPLETED: ["SELLER", "SYSTEM"], DISPUTED: BOTH },
    DISPUTED: { SHIPMENT_AUTHORIZED: TEAM, SHIPPED: TEAM, RECEIVED: TEAM, CANCELLED: TEAM, COMPLETED: TEAM },
  },
  BEFORE_SHIPPING: {
    AWAITING_BUYER: { AWAITING_PAYMENT: ["BUYER"], CANCELLED: ["SELLER"] },
    AWAITING_PAYMENT: { PAYMENT_PROCESSING: ["BUYER"], CANCELLED: BOTH },
    PAYMENT_PROCESSING: { SHIPMENT_AUTHORIZED: ["SELLER"], AWAITING_PAYMENT: ["SELLER"], DISPUTED: BOTH },
    SHIPMENT_AUTHORIZED: { SHIPPED: ["SELLER"], COMPLETED: ["BUYER"], DISPUTED: BOTH },
    SHIPPED: { COMPLETED: ["BUYER"], DISPUTED: BOTH },
    DISPUTED: { PAYMENT_PROCESSING: TEAM, SHIPMENT_AUTHORIZED: TEAM, SHIPPED: TEAM, CANCELLED: TEAM, COMPLETED: TEAM },
  },
};

/** `timing` absent : l'argent passe par un prestataire. */
export const canTransition = (from: S, to: S, by: Party, timing: PayTiming | null = null) =>
  (timing ? DIRECT[timing] : TRANSITIONS)[from]?.[to]?.includes(by) ?? false;

export const CLOSED: readonly S[] = ["PAYOUT_CONFIRMED", "COMPLETED", "CANCELLED", "REFUNDED"];
export const IN_PROGRESS: readonly S[] = [
  "AWAITING_BUYER", "AWAITING_PAYMENT", "PAYMENT_PROCESSING", "PAYMENT_CONFIRMED",
  "SHIPMENT_AUTHORIZED", "SHIPPED", "RECEIVED", "DISPUTED",
];
/** Ventes menées jusqu'au bout, avec ou sans prestataire. */
export const DONE: readonly S[] = ["PAYOUT_CONFIRMED", "COMPLETED"];
/** Statuts où l'argent est détenu par le prestataire de paiement. */
export const FUNDS_HELD: readonly S[] = ["PAYMENT_CONFIRMED", "SHIPMENT_AUTHORIZED", "SHIPPED", "RECEIVED", "DISPUTED"];

/** Rencontre en personne : l'accord (ou le paiement) est fait et le produit n'est pas encore reçu. */
export const canMeet = (s: S) => s === "SHIPMENT_AUTHORIZED" || s === "SHIPPED";
