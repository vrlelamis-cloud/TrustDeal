import { db } from "@/lib/db";

export type Factors = {
  identity: { points: number; max: 25; verified: boolean };
  contact: { points: number; max: 10; email: boolean; phone: boolean };
  deals: { points: number; max: 30; count: number };
  reviews: { points: number; max: 25; count: number; average: number | null };
  seniority: { points: number; max: 10; months: number };
};

/** Calcul pur. Les litiges n'entrent pas dans la formule : en ouvrir un ne fait pas baisser le score. */
export function computeScore(i: { identity: boolean; email: boolean; phone: boolean; deals: number; reviewCount: number; reviewAverage: number | null; months: number }) {
  // Peu d'avis = poids réduit ; plein effet à partir de 5 avis
  const weight = Math.min(i.reviewCount, 5) / 5;
  const factors: Factors = {
    identity: { points: i.identity ? 25 : 0, max: 25, verified: i.identity },
    contact: { points: (i.email ? 5 : 0) + (i.phone ? 5 : 0), max: 10, email: i.email, phone: i.phone },
    deals: { points: Math.min(i.deals, 10) * 3, max: 30, count: i.deals },
    reviews: { points: i.reviewAverage === null ? 0 : Math.round(((i.reviewAverage - 1) / 4) * 25 * weight), max: 25, count: i.reviewCount, average: i.reviewAverage },
    seniority: { points: Math.min(Math.floor(i.months), 10), max: 10, months: Math.floor(i.months) },
  };
  return { score: Object.values(factors).reduce((s, f) => s + f.points, 0), factors };
}

export async function refreshTrustScore(userId: string) {
  const [user, identity, deals, reviews] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    db.userVerification.count({ where: { userId, type: "IDENTITY", status: "APPROVED" } }),
    db.transaction.count({ where: { status: "PAYOUT_CONFIRMED", OR: [{ sellerId: userId }, { buyerId: userId }] } }),
    db.review.aggregate({ where: { targetId: userId }, _avg: { rating: true }, _count: true }),
  ]);
  const { score, factors } = computeScore({
    identity: identity > 0, email: !!user.emailVerifiedAt, phone: !!user.phoneVerifiedAt, deals,
    reviewCount: reviews._count, reviewAverage: reviews._avg.rating, months: (Date.now() - user.createdAt.getTime()) / (30 * 864e5),
  });
  await db.trustScore.upsert({
    where: { userId }, create: { userId, score, factors }, update: { score, factors, computedAt: new Date() },
  });
  return { score, factors };
}

export async function getTrustScore(userId: string) {
  const row = await db.trustScore.findUnique({ where: { userId } });
  if (row && row.computedAt > new Date(Date.now() - 864e5)) return { score: row.score, factors: row.factors as unknown as Factors };
  return refreshTrustScore(userId);
}
