import { Notice, PageTitle } from "@/components/ui";
import { i18n } from "@/server/page";
export const metadata = { title: "Confidentialité" };
export default async function Page() {
  const { t } = await i18n();
  const items: [string, string][] = [
    [t("Ce que nous enregistrons", "What we store"), t("Ton nom, ton email, ta ville si tu la donnes, ton numéro s'il est vérifié, et l'historique de tes transactions.", "Your name, email, city if provided, phone number if verified, and your deal history.")],
    [t("Ce que les autres voient", "What others see"), t("Ton prénom, l'initiale de ton nom, ta ville de vente et ton TrustScore. Jamais ton email ni ton téléphone.", "Your first name, last initial, selling city and TrustScore. Never your email or phone.")],
    [t("Pièce d'identité", "Identity document"), t("Elle est vue uniquement par la personne qui la contrôle. L'image est effacée dès la décision.", "It is only seen by the person who reviews it. The image is deleted once a decision is made.")],
    [t("Durées de conservation prévues", "Planned retention"), t("Notifications : 180 jours. Messages de démo : 30 jours. Photos non utilisées : 24 heures. Historique financier : conservé, même après la suppression du compte, sans ton nom.", "Notifications: 180 days. Demo messages: 30 days. Unused photos: 24 hours. Financial history: kept even after account deletion, without your name.")],
    [t("Tes droits", "Your rights"), t("Tu peux corriger ton profil et supprimer ton compte dans l'application. Une erreur dans ton TrustScore se signale depuis la page TrustScore.", "You can edit your profile and delete your account in the app. A mistake in your TrustScore can be reported from the TrustScore page.")],
  ];
  return <><PageTitle title={t("Confidentialité", "Privacy")} /><Notice tone="amber">{t("Projet de texte, à faire valider au regard de la loi n° 2024/017 sur les données personnelles.", "Draft text, to be reviewed against Law No. 2024/017 on personal data.")}</Notice><div className="mt-6 grid gap-6">{items.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-1 text-soft">{p}</p></section>)}</div></>;
}
