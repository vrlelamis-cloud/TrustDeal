import type { FeePayer } from "@/generated/prisma/enums";

export const MIN_PRICE_XAF = 100;
export const MAX_PRICE_XAF = 10_000_000;
export const MAX_DELIVERY_FEE_XAF = 500_000;

export type Breakdown = {
  priceXaf: number;
  deliveryFeeXaf: number;
  commissionBps: number;
  commissionXaf: number;
  commissionBuyerXaf: number;
  commissionSellerXaf: number;
  totalPaidXaf: number;
  sellerNetXaf: number;
};

const assertInt = (n: number, name: string) => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`${name} doit être un entier positif de FCFA`);
};

/**
 * Calcul en entiers uniquement. Le taux est en points de base (300 = 3 %).
 * La commission porte sur le prix du produit, pas sur la livraison ; arrondi au franc le plus proche.
 */
export function computeBreakdown(input: {
  priceXaf: number;
  deliveryFeeXaf?: number;
  commissionBps: number;
  feePayer: FeePayer;
}): Breakdown {
  const { priceXaf, commissionBps, feePayer } = input;
  const deliveryFeeXaf = input.deliveryFeeXaf ?? 0;
  assertInt(priceXaf, "Le prix");
  assertInt(deliveryFeeXaf, "Les frais de livraison");
  assertInt(commissionBps, "Le taux");
  if (priceXaf < MIN_PRICE_XAF || priceXaf > MAX_PRICE_XAF) throw new RangeError("Prix hors limites");
  if (deliveryFeeXaf > MAX_DELIVERY_FEE_XAF) throw new RangeError("Frais de livraison hors limites");
  if (commissionBps > 2000) throw new RangeError("Taux hors limites");

  const scaled = priceXaf * commissionBps + 5000;
  const commissionXaf = (scaled - (scaled % 10_000)) / 10_000;

  // Partage : le franc impair revient à l'acheteur
  const half = (commissionXaf - (commissionXaf % 2)) / 2;
  const commissionSellerXaf = feePayer === "SELLER" ? commissionXaf : feePayer === "SPLIT" ? half : 0;
  const commissionBuyerXaf = commissionXaf - commissionSellerXaf;

  return {
    priceXaf,
    deliveryFeeXaf,
    commissionBps,
    commissionXaf,
    commissionBuyerXaf,
    commissionSellerXaf,
    totalPaidXaf: priceXaf + deliveryFeeXaf + commissionBuyerXaf,
    sellerNetXaf: priceXaf + deliveryFeeXaf - commissionSellerXaf,
  };
}
