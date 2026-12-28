import { Notice, PageTitle } from "@/components/ui";
import { env, isDirectMode } from "@/lib/env";
import { i18n } from "@/server/page";
export const metadata = { title: "Conditions d'utilisation" };
export default async function Page() {
  const { t } = await i18n();
  const e = env();
  if (isDirectMode()) {
    const c: [string, string][] = [
      [t("Qui édite TrustDeal", "Who runs TrustDeal"), `${e.PUBLISHER}. ${t("Contact :", "Contact:")} ${e.CONTACT_EMAIL}.`],
      [t("Ce que fait TrustDeal", "What TrustDeal does"), t("TrustDeal aide deux personnes à écrire les conditions d'une vente, à suivre ses étapes et à garder un historique. TrustDeal n'est ni le vendeur, ni l'acheteur, ni le transporteur.", "TrustDeal helps two people write down the terms of a sale, follow its steps and keep a history. TrustDeal is not the seller, the buyer or the carrier.")],
      [t("L'argent", "Money"), t("L'acheteur paie le vendeur directement. TrustDeal n'encaisse, ne garde, ne verse et ne rembourse aucun argent. Les paiements affichés sont déclarés par les utilisateurs et ne sont pas vérifiés.", "The buyer pays the seller directly. TrustDeal does not collect, hold, pay out or refund any money. Payments shown are declared by users and are not verified.")],
      [t("Le prix du service", "Price of the service"), t("Le service est gratuit pendant le lancement. Toute option payante sera annoncée avant et acceptée séparément.", "The service is free during launch. Any paid option will be announced first and accepted separately.")],
      [t("Tes engagements", "Your commitments"), t("Avoir au moins 18 ans, donner ta vraie identité, décrire honnêtement le produit et ne déclarer un paiement ou une réception que si c'est vrai.", "Be at least 18, give your real identity, describe the item honestly and only declare a payment or delivery if it is true.")],
      [t("Ce qui est interdit", "What is not allowed"), t("Produits illégaux, contrefaits ou volés, armes, médicaments, fausses preuves, faux avis, comptes au nom d'une autre personne.", "Illegal, counterfeit or stolen goods, weapons, medicines, false evidence, fake reviews, accounts in someone else's name.")],
      [t("En cas de problème", "If something goes wrong"), t("Tu peux signaler une vente. L'équipe examine les éléments fournis, donne un avis, peut clore la vente et suspendre un compte. Cet avis ne remplace pas une décision de justice et ne t'empêche pas de porter plainte.", "You can report a deal. The team reviews what is provided, gives an opinion, and can close the deal and suspend an account. This opinion does not replace a court decision and does not stop you from filing a complaint.")],
      [t("Le TrustScore et le code de rencontre", "TrustScore and the meeting code"), t("Ce sont des repères. Ils ne prouvent ni l'identité ni l'honnêteté d'une personne.", "They are guides. They do not prove a person's identity or honesty.")],
    ];
    return <><PageTitle title={t("Conditions d'utilisation", "Terms of use")}>{t("Version du 28 décembre 2026.", "Version of 28 December 2026.")}</PageTitle><div className="grid gap-6">{c.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-1 break-words text-soft">{p}</p></section>)}</div></>;
  }
  const items: [string, string][] = [
    [t("Le rôle de TrustDeal", "What TrustDeal does"), t("TrustDeal met en relation un acheteur et un vendeur et suit chaque étape. TrustDeal ne détient pas l'argent : il est encaissé, gardé et versé par un partenaire de paiement habilité. Dans la version de démonstration, ce partenaire est simulé.", "TrustDeal connects a buyer and a seller and tracks each step. TrustDeal does not hold the money: a licensed payment partner collects, holds and pays it out. In the demo version, this partner is simulated.")],
    [t("La commission", "The fee"), t("Le taux et la personne qui le paie sont affichés avant l'accord. Ils ne changent plus ensuite.", "The rate and who pays it are shown before agreement. They do not change afterwards.")],
    [t("La réception", "Delivery"), t("L'acheteur vérifie le produit avant de confirmer. La confirmation déclenche le versement et ne peut pas être annulée.", "The buyer checks the item before confirming. Confirmation triggers the payout and cannot be undone.")],
    [t("Les litiges", "Disputes"), t("Tant que la réception n'est pas confirmée, chaque partie peut ouvrir un litige. L'argent reste bloqué jusqu'à la décision, prise à partir des preuves fournies.", "Until delivery is confirmed, either party can open a dispute. The money stays on hold until a decision is made from the evidence provided.")],
    [t("Ce qui est interdit", "What is not allowed"), t("Produits illégaux, contrefaits ou volés, fausses preuves, comptes au nom d'une autre personne.", "Illegal, counterfeit or stolen goods, false evidence, accounts in someone else's name.")],
  ];
  return <><PageTitle title={t("Conditions d'utilisation", "Terms of use")} /><Notice tone="amber">{t("Projet de texte, à faire valider par un juriste camerounais avant tout lancement réel.", "Draft text, to be reviewed by a Cameroonian lawyer before any real launch.")}</Notice><div className="mt-6 grid gap-6">{items.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-1 text-soft">{p}</p></section>)}</div></>;
}
