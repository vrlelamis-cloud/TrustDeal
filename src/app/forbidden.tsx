import { ErrorScreen } from "@/components/error-screen";
import { ButtonLink } from "@/components/ui";
import { i18n } from "@/server/page";
export default async function Forbidden() {
  const { t } = await i18n();
  return (
    <ErrorScreen code={t("Erreur 403", "Error 403")} title={t("Accès réservé", "Restricted access")} actions={<ButtonLink href="/accueil">{t("Aller à l'accueil", "Go to home")}</ButtonLink>}>
      {t("Cette page est réservée à l'équipe TrustDeal, ou ton rôle ne la couvre pas.", "This page is for the TrustDeal team, or your role does not cover it.")}
    </ErrorScreen>
  );
}
