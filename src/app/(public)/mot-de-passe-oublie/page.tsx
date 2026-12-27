import { ForgotForm } from "@/components/auth-forms";
import { PageTitle } from "@/components/ui";
import { i18n } from "@/server/page";
export const metadata = { title: "Mot de passe oublié" };
export default async function Page() {
  const { t } = await i18n();
  return <><PageTitle back="/connexion" backLabel={t("Connexion", "Log in")} title={t("Mot de passe oublié", "Forgot password")}>{t("Entre ton email. Nous t'envoyons un lien valable 30 minutes.", "Enter your email. We will send a link valid for 30 minutes.")}</PageTitle><ForgotForm /></>;
}
