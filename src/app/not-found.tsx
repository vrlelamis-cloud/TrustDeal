import { ButtonLink } from "@/components/ui";
import { i18n } from "@/server/page";
export default async function NotFound() {
  const { t } = await i18n();
  return (
    <main className="mx-auto grid min-h-[80vh] max-w-md place-content-center gap-3 px-5 text-center">
      <h1 className="text-3xl">{t("Page introuvable", "Page not found")}</h1>
      <p className="text-soft">{t("Cet élément n'existe pas, ou ton compte n'y a pas accès.", "This item does not exist, or your account cannot access it.")}</p>
      <ButtonLink href="/accueil">{t("Aller à l'accueil", "Go to home")}</ButtonLink>
    </main>
  );
}
