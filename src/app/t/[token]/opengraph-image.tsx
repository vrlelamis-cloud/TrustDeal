import { AppError } from "@/lib/errors";
import { previewImage } from "@/server/preview";
import { getInvitation } from "@/server/services/transactions";

export { contentType, size } from "@/server/preview";
export const alt = "Une vente TrustDeal : il manque la moitié de l'acheteur";
/** Aperçu WhatsApp du lien : produit, prix et demi-sceau. Un lien périmé montre seulement le sceau de TrustDeal. */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  try { return await previewImage((await getInvitation((await params).token, null)).deal); } catch (e) { if (e instanceof AppError) return previewImage(null); throw e; }
}
