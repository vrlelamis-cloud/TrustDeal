import { previewImage } from "@/server/preview";

export { contentType, size } from "@/server/preview";
export const alt = "TrustDeal : l'acheteur vérifie, le vendeur est payé";
export const dynamic = "force-dynamic"; // la mention « démo » suit la configuration en cours, pas celle de la construction
export default function Image() { return previewImage(null); }
