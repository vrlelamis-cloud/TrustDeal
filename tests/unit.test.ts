import { describe, expect, it } from "vitest";
import { TransactionStatus } from "@/generated/prisma/enums";
import { formatXaf } from "@/lib/format";
import { computeBreakdown } from "@/lib/money";
import { canTransition, CLOSED, TRANSITIONS } from "@/lib/status";
import { passwordSchema, phoneSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { computeScore } from "@/server/services/trustscore";

describe("commission", () => {
  it("50 000 FCFA à 3 % = 1 500 FCFA, payés par l'acheteur", () => {
    expect(computeBreakdown({ priceXaf: 50_000, commissionBps: 300, feePayer: "BUYER" })).toMatchObject({ commissionXaf: 1500, totalPaidXaf: 51_500, sellerNetXaf: 50_000 });
  });
  it("payée par le vendeur", () => {
    expect(computeBreakdown({ priceXaf: 50_000, commissionBps: 300, feePayer: "SELLER" })).toMatchObject({ totalPaidXaf: 50_000, sellerNetXaf: 48_500 });
  });
  it("partagée, avec un franc impair", () => {
    const b = computeBreakdown({ priceXaf: 5_050, commissionBps: 300, feePayer: "SPLIT" }); // 151,5 → 152
    expect(b.commissionXaf).toBe(152);
    const odd = computeBreakdown({ priceXaf: 5_030, commissionBps: 300, feePayer: "SPLIT" }); // 150,9 → 151
    expect([odd.commissionBuyerXaf, odd.commissionSellerXaf]).toEqual([76, 75]);
  });
  it("la livraison n'est pas commissionnée", () => {
    expect(computeBreakdown({ priceXaf: 50_000, deliveryFeeXaf: 2_000, commissionBps: 300, feePayer: "BUYER" })).toMatchObject({ commissionXaf: 1500, totalPaidXaf: 53_500, sellerNetXaf: 52_000 });
  });
  it("total payé = net vendeur + commission, toujours en entiers", () => {
    for (let price = 100; price < 9_000_000; price = price * 2 + 37)
      for (const bps of [0, 1, 299, 300, 1234, 2000])
        for (const feePayer of ["BUYER", "SELLER", "SPLIT"] as const) {
          const b = computeBreakdown({ priceXaf: price, deliveryFeeXaf: 777, commissionBps: bps, feePayer });
          expect(b.totalPaidXaf).toBe(b.sellerNetXaf + b.commissionXaf);
          expect(Object.values(b).every(Number.isSafeInteger)).toBe(true);
          expect(Math.abs(b.commissionXaf - (price * bps) / 10_000)).toBeLessThanOrEqual(0.5);
        }
  });
  it.each([0, -5, 99, 10_000_001, 100.5, NaN, Infinity])("refuse le prix %s", (priceXaf) => {
    expect(() => computeBreakdown({ priceXaf, commissionBps: 300, feePayer: "BUYER" })).toThrow();
  });
  it("affiche les FCFA et refuse un montant à virgule", () => {
    expect(formatXaf(51_500).replace(/\s/g, " ")).toBe("51 500 FCFA");
    expect(() => formatXaf(1.5)).toThrow();
  });
});

describe("statuts", () => {
  it("un statut clos est définitif", () => { for (const s of CLOSED) expect(TRANSITIONS[s]).toEqual({}); });
  it("seul le prestataire confirme un mouvement d'argent", () => {
    for (const from of Object.values(TransactionStatus))
      for (const to of ["PAYMENT_CONFIRMED", "PAYOUT_CONFIRMED", "REFUNDED"] as const)
        for (const by of ["SELLER", "BUYER", "ADMIN", "SYSTEM"] as const) expect(canTransition(from, to, by)).toBe(false);
  });
  it("un litige ne peut pas être contourné par une confirmation de réception", () => {
    for (const by of ["BUYER", "SELLER", "ADMIN", "SYSTEM", "PROVIDER"] as const) expect(canTransition("DISPUTED", "RECEIVED", by)).toBe(false);
  });
});

describe("entrées", () => {
  it.each(["6 70 00 00 00", "237670000000", "+237 670-00-00-00", "00237670000000"])("normalise %s", (p) => expect(phoneSchema.parse(p)).toBe("+237670000000"));
  it.each(["123", "570000000", "+33612345678", "67000000a"])("refuse %s", (p) => expect(phoneSchema.safeParse(p).success).toBe(false));
  it.each(["court1!", "aaaaaaaaaaa1", "uniquementdeslettres"])("refuse le mot de passe %s", (p) => expect(passwordSchema.safeParse(p).success).toBe(false));
  it("hache avec un sel différent à chaque fois", async () => {
    const [a, b] = await Promise.all([hashPassword("Secret-2026!"), hashPassword("Secret-2026!")]);
    expect(a).not.toBe(b);
    expect(await verifyPassword("Secret-2026!", a)).toBe(true);
    expect(await verifyPassword("Secret-2026?", a)).toBe(false);
  });
});

describe("TrustScore", () => {
  const base = { identity: true, email: true, phone: true, deals: 10, reviewCount: 5, reviewAverage: 5, months: 24 };
  it("reste entre 0 et 100", () => {
    expect(computeScore(base).score).toBe(100);
    expect(computeScore({ identity: false, email: false, phone: false, deals: 0, reviewCount: 0, reviewAverage: null, months: 0 }).score).toBe(0);
  });
  it("un seul avis pèse moins que cinq", () => {
    expect(computeScore({ ...base, reviewCount: 1 }).factors.reviews.points).toBe(5);
  });
});
