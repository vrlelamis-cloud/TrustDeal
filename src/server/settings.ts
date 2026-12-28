import { db } from "@/lib/db";
import { isDirectMode } from "@/lib/env";
import type { FeePayer } from "@/generated/prisma/enums";

export type Settings = { commissionBps: number; defaultFeePayer: FeePayer; invitationHours: number };
/** Valeurs de démonstration, modifiables dans l'administration. */
export const DEFAULTS: Settings = { commissionBps: 300, defaultFeePayer: "BUYER", invitationHours: 72 };

export async function getSettings(): Promise<Settings> {
  const row = await db.appSetting.findUnique({ where: { key: "platform" } });
  return { ...DEFAULTS, ...((row?.value as Partial<Settings>) ?? {}), ...(isDirectMode() ? { commissionBps: 0 } : {}) }; // sans prestataire, rien ne peut être prélevé
}
