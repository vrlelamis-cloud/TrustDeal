import { Notice, PageTitle } from "@/components/ui";
import { i18n } from "@/server/page";
export const metadata = { title: "Conditions d'utilisation" };
export default async function Page() {
  const { t } = await i18n();
  const items: [string, string][] = [
    [t("Le rôle de TrustDeal", "What TrustDeal does"), t("TrustDeal met en relation un acheteur et un vendeur et suit chaque étape. TrustDeal ne détient pas l'argent : il est encaissé, gardé et versé par un partenaire de paiement habilité. Dans la version de démonstration, ce partenaire est simulé.", "TrustDeal connects a buyer and a seller and tracks each step. TrustDeal does not hold the money: a licensed payment partner collects, holds and pays it out. In the demo version, this partner is simulated.")],
    [t("La commission", "The fee"), t("Le taux et la personne qui le paie sont affichés avant l'accord. Ils ne changent plus ensuite.", "The rate and who pays it are shown before agreement. They do not change afterwards.")],
    [t("La réception", "Delivery"), t("L'acheteur vérifie le produit avant de confirmer. La confirmation déclenche le versement et ne peut pas être annulée.", "The buyer checks the item before confirming. Confirmation triggers the payout and cannot be undone.")],
    [t("Les litiges", "Disputes"), t("Tant que la réception n'est pas confirmée, chaque partie peut ouvrir un litige. L'argent reste bloqué jusqu'à la décision, prise à partir des preuves fournies.", "Until delivery is confirmed, either party can open a dispute. The money stays on hold until a decision is made from the evidence provided.")],
    [t("Ce qui est interdit", "What is not allowed"), t("Produits illégaux, contrefaits ou volés, fausses preuves, comptes au nom d'une autre personne.", "Illegal, counterfeit or stolen goods, false evidence, accounts in someone else's name.")],
  ];
  return <><PageTitle title={t("Conditions d'utilisation", "Terms of use")} /><Notice tone="amber">{t("Projet de texte, à faire valider par un juriste camerounais avant tout lancement réel.", "Draft text, to be reviewed by a Cameroonian lawyer before any real launch.")}</Notice><div className="mt-6 grid gap-6">{items.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-1 text-soft">{p}</p></section>)}</div></>;
}
