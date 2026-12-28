import { Notice, PageTitle } from "@/components/ui";
import { env, isDirectMode } from "@/lib/env";
import { i18n } from "@/server/page";
export const metadata = { title: "Confidentialité" };
export default async function Page() {
  const { t } = await i18n();
  const e = env();
  if (isDirectMode()) {
    const c: [string, string][] = [
      [t("Qui est responsable", "Who is responsible"), `${e.PUBLISHER}. ${t("Pour toute question ou demande :", "For any question or request:")} ${e.CONTACT_EMAIL}.`],
      [t("Ce que nous enregistrons", "What we store"), t("Ton nom, ton email, ta ville et ta présentation si tu les donnes, tes photos de produits, tes ventes, tes achats, tes avis et tes signalements. Si tu vends, l'endroit où te payer que tu écris toi-même. Ton mot de passe est stocké sous une forme illisible.", "Your name, email, city and bio if given, item photos, sales, purchases, reviews and reports. If you sell, the payment details you write yourself. Your password is stored in an unreadable form.")],
      [t("Pourquoi", "Why"), t("Pour faire fonctionner tes ventes, te prévenir par email, éviter les abus et répondre aux signalements. Aucune publicité et aucune vente de données.", "To run your deals, notify you by email, prevent abuse and answer reports. No advertising and no sale of data.")],
      [t("Ce que les autres voient", "What others see"), t("Ton prénom, l'initiale de ton nom, ta ville de vente et ton TrustScore. Jamais ton email. L'endroit où te payer n'est montré qu'à l'acheteur qui a accepté la vente.", "Your first name, last initial, selling city and TrustScore. Never your email. Your payment details are only shown to the buyer who accepted the deal.")],
      [t("Où sont les données", "Where the data is"), t("Chez des hébergeurs situés hors du Cameroun. L'envoi des emails passe par un service de messagerie qui peut les traiter dans d'autres pays.", "With hosting providers outside Cameroon. Emails go through a mail service that may process them in other countries.")],
      [t("Combien de temps", "How long"), t("Notifications : 180 jours. Trace technique des emails : 30 jours. Photos non utilisées : 24 heures. Historique des ventes : conservé, même après la suppression du compte, sans ton nom ni ton email.", "Notifications: 180 days. Technical email log: 30 days. Unused photos: 24 hours. Deal history: kept even after account deletion, without your name or email.")],
      [t("Tes droits", "Your rights"), t("Tu peux corriger ton profil et supprimer ton compte dans l'application. Pour une copie de tes données ou pour contester une information, écris à l'adresse ci-dessus.", "You can edit your profile and delete your account in the app. For a copy of your data or to dispute something, write to the address above.")],
      ["Cookies", t("Un pour rester connecté, d'autres pour la langue et le thème. Aucun cookie publicitaire.", "One to stay logged in, others for language and theme. No advertising cookies.")],
    ];
    return <><PageTitle title={t("Confidentialité", "Privacy")}>{t("Version du 28 décembre 2026.", "Version of 28 December 2026.")}</PageTitle><div className="grid gap-6">{c.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-1 break-words text-soft">{p}</p></section>)}</div></>;
  }
  const items: [string, string][] = [
    [t("Ce que nous enregistrons", "What we store"), t("Ton nom, ton email, ta ville si tu la donnes, ton numéro s'il est vérifié, et l'historique de tes transactions.", "Your name, email, city if provided, phone number if verified, and your deal history.")],
    [t("Ce que les autres voient", "What others see"), t("Ton prénom, l'initiale de ton nom, ta ville de vente et ton TrustScore. Jamais ton email ni ton téléphone.", "Your first name, last initial, selling city and TrustScore. Never your email or phone.")],
    [t("Pièce d'identité", "Identity document"), t("Elle est vue uniquement par la personne qui la contrôle. L'image est effacée dès la décision.", "It is only seen by the person who reviews it. The image is deleted once a decision is made.")],
    [t("Durées de conservation prévues", "Planned retention"), t("Notifications : 180 jours. Messages de démo : 30 jours. Photos non utilisées : 24 heures. Historique financier : conservé, même après la suppression du compte, sans ton nom.", "Notifications: 180 days. Demo messages: 30 days. Unused photos: 24 hours. Financial history: kept even after account deletion, without your name.")],
    [t("Tes droits", "Your rights"), t("Tu peux corriger ton profil et supprimer ton compte dans l'application. Une erreur dans ton TrustScore se signale depuis la page TrustScore.", "You can edit your profile and delete your account in the app. A mistake in your TrustScore can be reported from the TrustScore page.")],
  ];
  return <><PageTitle title={t("Confidentialité", "Privacy")} /><Notice tone="amber">{t("Projet de texte, à faire valider au regard de la loi n° 2024/017 sur les données personnelles.", "Draft text, to be reviewed against Law No. 2024/017 on personal data.")}</Notice><div className="mt-6 grid gap-6">{items.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-1 text-soft">{p}</p></section>)}</div></>;
}
