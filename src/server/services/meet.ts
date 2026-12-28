import { conflict } from "@/lib/errors";
import { canMeet } from "@/lib/status";
import { hmac } from "../crypto";
import type { SessionUser } from "../session";
import { participant } from "./transactions";

/** Durée d'un code, en millisecondes. */
export const MEET_SLOT = 30_000;
/** Même code pour les deux comptes de la vente, différent à chaque créneau. Calculé avec le secret du serveur, jamais enregistré. */
export const meetCode = (id: string, slot: number) => String(Number.parseInt(hmac(`meet:${id}:${slot}`).slice(0, 8), 16) % 10_000).padStart(4, "0");

/** Le code prouve que les deux comptes de la vente sont là. Il ne prouve pas l'identité d'une personne. */
export async function meet(user: SessionUser, id: string, now = Date.now()) {
  const { t, by } = await participant(user, id);
  if (!canMeet(t.status)) throw t.payTiming ? conflict("La rencontre s'ouvre après l'accord et se ferme à la réception.", "Meeting mode opens once you agree and closes on delivery.", "MEET_CLOSED") : conflict("La rencontre s'ouvre quand le paiement est gardé par le partenaire et se ferme à la réception.", "Meeting mode opens once the partner holds the payment and closes on delivery.", "MEET_CLOSED");
  const slot = Math.floor(now / MEET_SLOT);
  // Le code suivant part avec l'actuel : les deux téléphones changent au même instant, même avec un réseau lent
  return { role: by, now, slotMs: MEET_SLOT, codes: [meetCode(id, slot), meetCode(id, slot + 1)] };
}
export type MeetInfo = Awaited<ReturnType<typeof meet>>;
