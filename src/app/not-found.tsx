import { ErrorScreen } from "@/components/error-screen";
import { ButtonLink } from "@/components/ui";
import { i18n } from "@/server/page";
export default async function NotFound() {
  const { t } = await i18n();
  return (
    <ErrorScreen code={t("Erreur 404", "Error 404")} title={t("Page introuvable", "Page not found")} actions={<ButtonLink href="/accueil">{t("Aller à l'accueil", "Go to home")}</ButtonLink>}>
      {t("Cet élément n'existe pas, ou ton compte n'y a pas accès.", "This item does not exist, or your account cannot access it.")}
    </ErrorScreen>
  );
}
