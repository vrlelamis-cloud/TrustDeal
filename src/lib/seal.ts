import type { PayTiming, TransactionStatus } from "@/generated/prisma/enums";

/**
 * Le sceau d'une vente : un dessin gravé (guilloche) calculé à partir de sa référence.
 * Même référence, même dessin, sur le serveur comme sur le téléphone. Rien n'est enregistré.
 *
 * Repère : carré de 1000, centre 500. Quatre anneaux, un par étape (accord, paiement, expédition, réception),
 * coupés en deux par une ligne en S propre à chaque vente. La pièce d'or se loge au centre.
 */
export const SOCKET = 226;
const BANDS = [[252, 306], [316, 366], [376, 421], [431, 472]] as const;
export const RIM = 489;
const TAU = Math.PI * 2;

type Point = [number, number];
/** `turn` : angle (degrés) entre deux brins du même anneau. */
export type Ring = { d: string; strands: number; turn: number };
export type SealArt = { rings: Ring[]; cut: string; left: string; right: string; ground: string };

/** Suite de nombres stable : elle dépend seulement du texte donné. */
function random(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let v = Math.imul(h ^ (h >>> 15), 1 | h);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

/** Transforme une courbe en tracé SVG court et lisse (Bézier, tangentes exactes, nombres entiers). */
function trace(at: (u: number) => Point, from: number, to: number, parts: number, closed: boolean): string {
  const h = (to - from) / parts, e = h / 500, R = Math.round;
  const knot = (i: number) => {
    const u = from + i * h, [x, y] = at(u), [xa, ya] = at(u - e), [xb, yb] = at(u + e);
    return { x, y, dx: (((xb - xa) / (2 * e)) * h) / 3, dy: (((yb - ya) / (2 * e)) * h) / 3 };
  };
  let a = knot(0), px = R(a.x), py = R(a.y), d = `M${px} ${py}c`;
  const n = (v: number) => (v < 0 ? `${v}` : ` ${v}`);
  for (let i = 1; i <= parts; i++) {
    const b = knot(i), qx = R(b.x), qy = R(b.y);
    d += n(R(a.x + a.dx) - px) + n(R(a.y + a.dy) - py) + n(R(b.x - b.dx) - px) + n(R(b.y - b.dy) - py) + n(qx - px) + n(qy - py);
    a = b; px = qx; py = qy;
  }
  return closed ? `${d}z` : d;
}

function ring(next: () => number, k: number): Ring {
  const [inner, outer] = BANDS[k], mid = (inner + outer) / 2, amp = (outer - inner) / 2;
  const kind = Math.floor(next() * 4), waves = [9, 13, 18, 24][k] + Math.floor(next() * [8, 10, 12, 14][k]), strands = (kind === 1 ? 2 : 3) + Math.floor(next() * 3);
  const phase = next() * TAU, lobes = 3 + Math.floor(next() * 4), side = next() < 0.5 ? 1 : -1;
  const polar = (r: number, a: number): Point => [500 + r * Math.cos(a), 500 + r * Math.sin(a)];
  const shapes: ((a: number) => Point)[] = [
    (a) => polar(mid + amp * Math.sin(waves * a + phase), a), // tresse
    (a) => { const [x, y] = polar(mid, a), w = side * waves * a + phase; return [x + amp * Math.cos(a + w), y + amp * Math.sin(a + w)]; }, // boucles
    (a) => polar(mid + amp * (0.7 * Math.sin(waves * a) + 0.3 * Math.sin(2 * waves * a + phase)), a), // vagues dentelées
    (a) => polar(mid + amp * Math.sin(waves * a) * (0.62 + 0.38 * Math.cos(lobes * a + phase)), a), // éventails
  ];
  return { d: trace(shapes[kind], 0, TAU, waves * (kind === 1 ? 4 : kind === 2 ? 4 : 2), true), strands, turn: 360 / waves / strands };
}

export function sealArt(seed: string): SealArt {
  const next = random(seed);
  const rings = BANDS.map((_, k) => ring(next, k));
  const way = next() < 0.5 ? 1 : -1, a = way * (62 + next() * 40), b = (next() - 0.5) * 56, shift = (next() - 0.5) * 0.9, tail = next() * TAU;
  const line = trace((y) => [500 + a * Math.sin((y / 1000) * TAU + shift) + b * Math.sin((y / 1000) * 2 * TAU + tail), y], -60, 1060, 8, false);
  const top = line.slice(1, line.indexOf("c")).split(" ")[0];
  // `ground` : la même coupe, prolongée tout droit vers le haut et le bas pour partager le fond de la page
  return { rings, cut: line, left: `${line}L-200 1060V-60z`, right: `${line}L1200 1060V-60z`, ground: `${line}V4000H-4000V-4000H${top}z` };
}

/** Angles des quatre anneaux pour un montant : le cadran tourne quand le prix change. */
export function dial(seed: string): number[] {
  const next = random(`cadran:${seed}`);
  return BANDS.map((_, k) => (k % 2 ? -1 : 1) * Math.round(20 + next() * 150));
}

export type Place = "buyer" | "moving" | "held" | "blocked" | "seller";
/** `lit` : anneaux allumés, des deux côtés ou par moitié [acheteur, vendeur]. `gap` : écart entre les moitiés ; elles se rapprochent à chaque étape. */
export type SealState = { lit: number | [number, number]; place: Place; gap: number; tone: "live" | "done" | "blocked" | "void"; buyerHere: boolean };
const live = (lit: number, place: Place, gap: number): SealState => ({ lit, place, gap, tone: "live", buyerHere: true });
export const SEAL: Record<TransactionStatus, SealState> = {
  AWAITING_BUYER: { lit: [0, 1], place: "buyer", gap: 62, tone: "live", buyerHere: false },
  AWAITING_PAYMENT: live(1, "buyer", 44),
  PAYMENT_PROCESSING: live(1, "moving", 44),
  PAYMENT_CONFIRMED: live(2, "held", 30),
  SHIPMENT_AUTHORIZED: live(2, "held", 30),
  SHIPPED: live(3, "held", 16),
  RECEIVED: live(4, "held", 0),
  PAYOUT_CONFIRMED: { lit: 4, place: "seller", gap: 0, tone: "done", buyerHere: true },
  COMPLETED: { lit: 4, place: "seller", gap: 0, tone: "done", buyerHere: true },
  DISPUTED: { lit: 2, place: "blocked", gap: 62, tone: "blocked", buyerHere: true },
  CANCELLED: { lit: 0, place: "buyer", gap: 62, tone: "void", buyerHere: true },
  REFUNDED: { lit: 0, place: "buyer", gap: 62, tone: "void", buyerHere: true },
};
/** Paiement direct : la pièce n'est jamais au centre, car personne ne garde l'argent entre les deux. */
const DIRECT_SEAL: Record<PayTiming, Partial<Record<TransactionStatus, SealState>>> = {
  ON_DELIVERY: { SHIPMENT_AUTHORIZED: live(1, "buyer", 44), SHIPPED: live(3, "buyer", 16), RECEIVED: live(4, "moving", 0), DISPUTED: { lit: 1, place: "buyer", gap: 62, tone: "blocked", buyerHere: true } },
  BEFORE_SHIPPING: { SHIPMENT_AUTHORIZED: live(2, "seller", 30), SHIPPED: live(3, "seller", 16), DISPUTED: { lit: 1, place: "moving", gap: 62, tone: "blocked", buyerHere: true } },
};
export const sealState = (s: TransactionStatus, timing: PayTiming | null = null): SealState => (timing && DIRECT_SEAL[timing][s]) || SEAL[s];
/** Où se pose la pièce, dans le repère du sceau. Trois arrêts : acheteur, partenaire, vendeur. */
export const COIN_X: Record<Place, number> = { buyer: 142, moving: 320, held: 500, blocked: 500, seller: 858 };
