import type { FilePurpose } from "@/generated/prisma/enums";
import { cloudflareRequest } from "@/lib/cloudflare";
import { db, type Tx } from "@/lib/db";
import { AppError, notFound } from "@/lib/errors";
import { audit } from "./audit";
import { createHash } from "node:crypto";
import { isUuid } from "./api";
import type { SessionUser } from "./session";

export const MAX_UPLOAD = 6_000_000;
const badImage = () => new AppError(415, "BAD_IMAGE", "Envoie une photo JPEG, PNG ou WebP.", "Send a JPEG, PNG or WebP photo.");

async function reencode(input: Buffer, size: number, quality: number): Promise<Buffer> {
  const images = cloudflareRequest()?.env.IMAGES;
  if (images) {
    const stream = () => new Blob([new Uint8Array(input)]).stream() as ReadableStream;
    const { format, width = 0, height = 0 } = await images.info(stream());
    if (!["image/jpeg", "image/png", "image/webp"].includes(format) || width * height > 50_000_000) throw badImage();
    const out = await images.input(stream()).transform({ width: size, height: size, fit: "scale-down" }).output({ format: "image/webp", quality, anim: false });
    return Buffer.from(await out.response().arrayBuffer());
  }
  const { default: sharp } = await import("sharp");
  const img = sharp(input, { limitInputPixels: 50_000_000, failOn: "error" });
  const { format } = await img.metadata();
  if (!format || !["jpeg", "png", "webp"].includes(format)) throw badImage();
  return img.rotate().resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();
}

/**
 * Le type annoncé par le navigateur est ignoré : l'image est décodée puis entièrement réencodée.
 * Cela élimine tout contenu caché et les métadonnées (dont la position GPS).
 */
export async function storeImage(ownerId: string, purpose: FilePurpose, input: Buffer) {
  let out: Buffer;
  try {
    const product = purpose === "PRODUCT_PHOTO";
    out = await reencode(input, product ? 1100 : 1800, product ? 72 : 82);
  } catch (e) {
    console.error("[image] refusée", (e as Error).message);
    throw badImage();
  }
  // Fichiers envoyés mais jamais rattachés : plafond par utilisateur
  const pending = await db.storedFile.count({ where: { ownerId, productId: null, evidence: null, verification: null } });
  if (pending >= 40) throw new AppError(429, "TOO_MANY_FILES", "Trop de photos envoyées sans être utilisées. Réessaie demain.", "Too many unused uploads. Try again tomorrow.");
  const f = await db.storedFile.create({
    data: { ownerId, purpose, mimeType: "image/webp", sizeBytes: out.length, sha256: createHash("sha256").update(out).digest("hex"), data: new Uint8Array(out) },
    select: { id: true, sizeBytes: true },
  });
  return f;
}

/** Vérifie que ces fichiers appartiennent à l'utilisateur et ne servent pas déjà ailleurs. */
export async function assertOwnFiles(tx: Tx, ids: string[], ownerId: string, purpose: FilePurpose) {
  const unique = [...new Set(ids)];
  const n = await tx.storedFile.count({ where: { id: { in: unique }, ownerId, purpose, productId: null, evidence: null, verification: null } });
  if (n !== unique.length) throw new AppError(422, "BAD_FILE", "Une des photos est introuvable. Ajoute-la de nouveau.", "One of the photos cannot be found. Add it again.");
  return unique;
}

export async function readFile(id: string, user: SessionUser | null, token: string | null) {
  if (!isUuid(id)) throw notFound();
  const f = await db.storedFile.findUnique({
    where: { id },
    include: {
      product: { select: { transaction: { select: { sellerId: true, buyerId: true, invitations: { select: { token: true, status: true, expiresAt: true } } } } } },
      evidence: { select: { dispute: { select: { transaction: { select: { sellerId: true, buyerId: true } } } } } },
    },
  });
  if (!f?.data) throw notFound();
  const can = (p: string) => user?.role === "ADMIN" && (user.permissions as string[]).includes(p);
  const party = (t?: { sellerId: string; buyerId: string | null } | null) => !!user && !!t && (t.sellerId === user.id || t.buyerId === user.id);

  let ok = false;
  if (f.purpose === "PRODUCT_PHOTO") {
    const t = f.product?.transaction;
    ok = party(t) || can("TRANSACTIONS_READ") || (!t && f.ownerId === user?.id)
      || !!t?.invitations.some((i) => i.token === token && i.status === "ACTIVE" && i.expiresAt > new Date());
  } else if (f.purpose === "DISPUTE_EVIDENCE") {
    ok = party(f.evidence?.dispute.transaction) || can("DISPUTES_MANAGE") || (!f.evidence && f.ownerId === user?.id);
  } else {
    // Pièce d'identité : jamais publique, réservée au contrôle manuel, chaque consultation est tracée
    ok = can("IDENTITY_REVIEW");
    if (ok) await audit({ action: "identity.document_viewed", actorId: user!.id, actorType: "ADMIN", targetType: "StoredFile", targetId: f.id });
  }
  if (!ok) throw notFound();
  return { data: f.data, mimeType: f.mimeType, isPublic: false, sensitive: f.purpose === "IDENTITY_DOCUMENT" };
}
