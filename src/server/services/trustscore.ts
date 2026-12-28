import { db } from "@/lib/db";
import { isDirectMode } from "@/lib/env";
import { DONE } from "@/lib/status";

export type Factors = {
  identity: { points: number; max: number; verified: boolean };
  contact: { points: number; max: number; email: boolean; phone: boolean };
  deals: { points: number; max: number; count: number };
  reviews: { points: number; max: number; count: number; average: number | null };
  seniority: { points: number; max: 10; months: number };
};

type Weights = { identity: number; contact: number; deal: number; reviews: number };
const HELD: Weights = { identity: 25, contact: 10, deal: 3, reviews: 25 };
/** Version officielle : ni pièce d'identité ni SMS, donc le score repose sur l'email, les ventes, les avis et l'ancienneté. */
export const DIRECT_WEIGHTS: Weights = { identity: 0, contact: 10, deal: 5, reviews: 30 };

/** Calcul pur. Les litiges n'entrent pas dans la formule : en ouvrir un ne fait pas baisser le score. */
export function computeScore(i: { identity: boolean; email: boolean; phone: boolean; deals: number; reviewCount: number; reviewAverage: number | null; months: number }, w: Weights = HELD) {
  // Peu d'avis = poids réduit ; plein effet à partir de 5 avis
  const weight = Math.min(i.reviewCount, 5) / 5;
  const factors: Factors = {
    identity: { points: i.identity ? w.identity : 0, max: w.identity, verified: i.identity },
    contact: { points: w.identity ? (i.email ? 5 : 0) + (i.phone ? 5 : 0) : i.email ? w.contact : 0, max: w.contact, email: i.email, phone: i.phone },
    deals: { points: Math.min(i.deals, 10) * w.deal, max: 10 * w.deal, count: i.deals },
    reviews: { points: i.reviewAverage === null ? 0 : Math.round(((i.reviewAverage - 1) / 4) * w.reviews * weight), max: w.reviews, count: i.reviewCount, average: i.reviewAverage },
    seniority: { points: Math.min(Math.floor(i.months), 10), max: 10, months: Math.floor(i.months) },
  };
  return { score: Object.values(factors).reduce((s, f) => s + f.points, 0), factors };
}

export async function refreshTrustScore(userId: string) {
  const [user, identity, deals, reviews] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: userId } }),
    db.userVerification.count({ where: { userId, type: "IDENTITY", status: "APPROVED" } }),
    db.transaction.findMany({ where: { status: { in: [...DONE] }, OR: [{ sellerId: userId }, { buyerId: userId }] }, select: { sellerId: true, buyerId: true, payTiming: true } }),
    db.review.findMany({ where: { targetId: userId }, select: { rating: true, authorId: true, transaction: { select: { payTiming: true } } } }),
  ]);
  // Une vente directe ne coûte rien : plusieurs ventes avec la même personne comptent une fois, pour ne pas gonfler un score entre amis
  const once = new Set<string>();
  const real = deals.filter((d) => { if (!d.payTiming) return true; const other = (d.sellerId === userId ? d.buyerId : d.sellerId) ?? ""; return !once.has(other) && !!once.add(other); }).length;
  const byAuthor = new Map<string, number[]>();
  reviews.forEach((r, i) => { const k = r.transaction.payTiming ? r.authorId : `${i}`; byAuthor.set(k, [...(byAuthor.get(k) ?? []), r.rating]); });
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, notes = [...byAuthor.values()].map(mean);
  const { score, factors } = computeScore({
    identity: identity > 0, email: !!user.emailVerifiedAt, phone: !!user.phoneVerifiedAt, deals: real,
    reviewCount: notes.length, reviewAverage: notes.length ? mean(notes) : null, months: (Date.now() - user.createdAt.getTime()) / (30 * 864e5),
  }, isDirectMode() ? DIRECT_WEIGHTS : HELD);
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
