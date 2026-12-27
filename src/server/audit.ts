import type { ActorType } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";

/** Ne jamais mettre ici de mot de passe, jeton, code ou numéro complet. */
export const audit = (
  entry: {
    action: string; actorId?: string | null; actorType?: ActorType;
    targetType?: string; targetId?: string; ipHash?: string | null; metadata?: Prisma.InputJsonValue;
  },
  tx: Tx = db,
) =>
  tx.auditLog.create({
    data: { ...entry, actorType: entry.actorType ?? (entry.actorId ? "USER" : "SYSTEM") },
  });
