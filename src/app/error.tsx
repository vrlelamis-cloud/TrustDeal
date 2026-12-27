"use client";
import { ErrorScreen } from "@/components/error-screen";
import { useI18n } from "@/components/i18n-provider";
import { Button, ButtonLink } from "@/components/ui";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <ErrorScreen code={t("Erreur 500", "Error 500")} title={t("La page n'a pas pu s'afficher", "The page could not be displayed")}
      actions={<><Button onClick={reset}>{t("Réessayer", "Try again")}</Button><ButtonLink variant="ghost" href="/accueil">{t("Aller à l'accueil", "Go to home")}</ButtonLink></>}>
      {t("Ta transaction n'a pas été modifiée. Vérifie ta connexion puis réessaie.", "Your deal was not changed. Check your connection and try again.")}
    </ErrorScreen>
  );
}
