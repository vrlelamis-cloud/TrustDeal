"use client";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto grid min-h-[80vh] max-w-md place-content-center gap-3 px-5 text-center">
      <h1 className="text-3xl">{t("La page n'a pas pu s'afficher", "The page could not be displayed")}</h1>
      <p className="text-soft">{t("Ta transaction n'a pas été modifiée. Vérifie ta connexion puis réessaie.", "Your deal was not changed. Check your connection and try again.")}</p>
      <Button onClick={reset}>{t("Réessayer", "Try again")}</Button>
    </main>
  );
}
