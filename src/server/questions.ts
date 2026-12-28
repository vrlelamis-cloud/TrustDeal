import { isDemoMode, isDirectMode } from "@/lib/env";
import type { Lang, T } from "@/lib/i18n";
import { getSettings } from "./settings";

/** Mêmes réponses sur l'accueil et dans l'aide. */
export async function questions(t: T, lang: Lang) {
  if (isDirectMode()) return [
    [t("TrustDeal garde-t-il l'argent ?", "Does TrustDeal hold the money?"), t("Non. L'acheteur paie le vendeur directement. TrustDeal écrit l'accord et garde l'historique, mais ne peut ni bloquer ni rendre de l'argent.", "No. The buyer pays the seller directly. TrustDeal writes the deal down and keeps the history, but cannot block or return money.")],
    [t("Quand dois-je payer ?", "When should I pay?"), t("À la remise, après avoir vérifié le produit : c'est le choix conseillé. Si un vendeur demande l'argent avant l'envoi, TrustDeal t'avertit du risque. Évite-le avec une personne que tu ne connais pas.", "On handover, after checking the item: that is the recommended choice. If a seller asks for money before shipping, TrustDeal warns you of the risk. Avoid it with someone you do not know.")],
    [t("Et si le produit n'est pas conforme ?", "What if the item is not as described?"), t("Refuse-le et garde ton argent. Si tu as déjà payé, signale le problème avec des photos : l'équipe examine le dossier et peut suspendre un compte, mais pas rembourser.", "Refuse it and keep your money. If you already paid, report the problem with photos: the team reviews the case and can suspend an account, but cannot refund.")],
    [t("Combien ça coûte ?", "How much does it cost?"), t("Rien pendant le lancement. Si des options payantes arrivent, elles seront annoncées avant.", "Nothing during launch. If paid options come, they will be announced first.")],
    [t("Que montre le TrustScore ?", "What does the TrustScore show?"), t("Les ventes terminées, les avis, l'email confirmé et l'ancienneté. C'est un repère, pas une garantie : TrustDeal ne contrôle pas l'identité des personnes.", "Completed deals, reviews, a confirmed email and seniority. It is a guide, not a guarantee: TrustDeal does not check people's identity.")],
    [t("C'est quoi, le sceau ?", "What is the seal?"), t("Un dessin calculé à partir de la référence de la vente : chaque vente a le sien. Quand vous vous retrouvez, vos deux téléphones le reforment et affichent le même code.", "A drawing worked out from the deal's reference: every deal has its own. When you meet, your two phones put it back together and show the same code.")],
  ] as [string, string][];
  const rate = ((await getSettings()).commissionBps / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  return [
    [t("Qui garde l'argent ?", "Who holds the money?"), isDemoMode() ? t("Dans cette démo, personne : aucun argent ne circule. Dans la version réelle, ce sera un partenaire de paiement agréé, jamais TrustDeal.", "In this demo, nobody: no money moves. In the real version, it will be a licensed payment partner, never TrustDeal.") : t("Un partenaire de paiement agréé. TrustDeal ne détient jamais les fonds.", "A licensed payment partner. TrustDeal never holds the funds.")],
    [t("Quand le vendeur est-il payé ?", "When is the seller paid?"), t("Après que l'acheteur a vérifié le produit et confirmé la réception.", "After the buyer has checked the item and confirmed delivery.")],
    [t("Et si le produit n'est pas conforme ?", "What if the item is not as described?"), t("L'acheteur ouvre un litige avant de confirmer. L'argent est bloqué et l'équipe tranche avec les preuves des deux personnes.", "The buyer opens a dispute before confirming. The money is put on hold and the team decides using evidence from both people.")],
    [t("Combien ça coûte ?", "How much does it cost?"), t(`${rate} % du prix du produit. Le vendeur choisit qui paie : lui, l'acheteur ou les deux. Le montant s'affiche avant l'accord.`, `${rate}% of the item price. The seller chooses who pays: the seller, the buyer or both. The amount is shown before anyone agrees.`)],
    [t("Que montre le TrustScore ?", "What does the TrustScore show?"), t("Les ventes terminées, les avis et les vérifications d'une personne. C'est un repère, pas une garantie.", "A person's completed deals, reviews and verifications. It is a guide, not a guarantee.")],
    [t("C'est quoi, le sceau ?", "What is the seal?"), t("Un dessin calculé à partir de la référence de la vente : chaque vente a le sien. Il se remplit anneau par anneau, et la pièce montre où est l'argent. Il t'aide à reconnaître ta vente et à voir où elle en est.", "A drawing worked out from the deal's reference: every deal has its own. It fills in ring by ring, and the coin shows where the money is. It helps you recognise your deal and see how far it has gone.")],
  ] as [string, string][];
}
