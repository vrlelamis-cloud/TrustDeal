import { ButtonLink, Card, PageTitle } from "@/components/ui";
import { isDemoMode } from "@/lib/env";
import { i18n } from "@/server/page";
import { getSettings } from "@/server/settings";
export const metadata = { title: "Aide" };
export default async function Page() {
  const { t, lang } = await i18n();
  const rate = ((await getSettings()).commissionBps / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  const qa: [string, string][] = [
    [t("Qui garde l'argent ?", "Who holds the money?"), isDemoMode() ? t("Dans cette démo, personne : aucun argent ne circule. Dans la version réelle, ce sera un partenaire de paiement agréé, jamais TrustDeal.", "In this demo, nobody: no money moves. In the real version, it will be a licensed payment partner, never TrustDeal.") : t("Un partenaire de paiement agréé. TrustDeal ne détient jamais les fonds.", "A licensed payment partner. TrustDeal never holds the funds.")],
    [t("Quand le vendeur est-il payé ?", "When is the seller paid?"), t("Après que l'acheteur a vérifié le produit et confirmé la réception.", "After the buyer has checked the item and confirmed delivery.")],
    [t("Et si le produit n'est pas conforme ?", "What if the item is not as described?"), t("L'acheteur ouvre un litige avant de confirmer. L'argent est bloqué et l'équipe tranche avec les preuves des deux personnes.", "The buyer opens a dispute before confirming. The money is put on hold and the team decides using evidence from both people.")],
    [t("Combien ça coûte ?", "How much does it cost?"), t(`${rate} % du prix du produit. Le vendeur choisit qui paie : lui, l'acheteur ou les deux. Le montant s'affiche avant l'accord.`, `${rate}% of the item price. The seller chooses who pays: the seller, the buyer or both. The amount is shown before anyone agrees.`)],
    [t("Que montre le TrustScore ?", "What does the TrustScore show?"), t("Les ventes terminées, les avis et les vérifications d'une personne. C'est un repère, pas une garantie.", "A person's completed deals, reviews and verifications. It is a guide, not a guarantee.")],
  ];
  return (
    <>
      <PageTitle back="/bienvenue" backLabel={t("Accueil", "Home")} title={t("Questions fréquentes", "Common questions")} />
      <Card><div className="-my-2 divide-y divide-line">{qa.map(([q, a]) => (
        <details key={q} className="group py-1"><summary className="flex min-h-12 list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">{q}<span className="text-2xl leading-none text-soft transition-transform duration-200 group-open:rotate-45" aria-hidden>+</span></summary><p className="pb-3 text-soft">{a}</p></details>
      ))}</div></Card>
      <div className="mt-5 grid"><ButtonLink href="/inscription">{t("Créer mon compte", "Create my account")}</ButtonLink></div>
    </>
  );
}
