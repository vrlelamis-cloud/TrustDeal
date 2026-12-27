import { isDemoMode } from "@/lib/env";
import type { Lang, T } from "@/lib/i18n";
import { getSettings } from "./settings";

/** Mêmes réponses sur l'accueil et dans l'aide. */
export async function questions(t: T, lang: Lang) {
  const rate = ((await getSettings()).commissionBps / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  return [
    [t("Qui garde l'argent ?", "Who holds the money?"), isDemoMode() ? t("Dans cette démo, personne : aucun argent ne circule. Dans la version réelle, ce sera un partenaire de paiement agréé, jamais TrustDeal.", "In this demo, nobody: no money moves. In the real version, it will be a licensed payment partner, never TrustDeal.") : t("Un partenaire de paiement agréé. TrustDeal ne détient jamais les fonds.", "A licensed payment partner. TrustDeal never holds the funds.")],
    [t("Quand le vendeur est-il payé ?", "When is the seller paid?"), t("Après que l'acheteur a vérifié le produit et confirmé la réception.", "After the buyer has checked the item and confirmed delivery.")],
    [t("Et si le produit n'est pas conforme ?", "What if the item is not as described?"), t("L'acheteur ouvre un litige avant de confirmer. L'argent est bloqué et l'équipe tranche avec les preuves des deux personnes.", "The buyer opens a dispute before confirming. The money is put on hold and the team decides using evidence from both people.")],
    [t("Combien ça coûte ?", "How much does it cost?"), t(`${rate} % du prix du produit. Le vendeur choisit qui paie : lui, l'acheteur ou les deux. Le montant s'affiche avant l'accord.`, `${rate}% of the item price. The seller chooses who pays: the seller, the buyer or both. The amount is shown before anyone agrees.`)],
    [t("Que montre le TrustScore ?", "What does the TrustScore show?"), t("Les ventes terminées, les avis et les vérifications d'une personne. C'est un repère, pas une garantie.", "A person's completed deals, reviews and verifications. It is a guide, not a guarantee.")],
  ] as [string, string][];
}
