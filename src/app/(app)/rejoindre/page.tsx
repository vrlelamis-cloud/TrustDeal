import { JoinForm } from "@/components/deal-actions";
import { PageTitle } from "@/components/ui";
import { i18n, requireUser } from "@/server/page";
export const metadata = { title: "Rejoindre une transaction" };
export default async function Page() {
  await requireUser("/rejoindre");
  const { t } = await i18n();
  return <><PageTitle back="/accueil" backLabel={t("Accueil", "Home")} title={t("Rejoindre une transaction", "Join a deal")}>{t("Colle le lien envoyé par le vendeur. Tu verras tout avant d'accepter.", "Paste the link from the seller. You will see everything before accepting.")}</PageTitle><JoinForm /></>;
}
