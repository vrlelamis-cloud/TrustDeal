import { ButtonLink, Card, PageTitle, Questions } from "@/components/ui";
import { i18n } from "@/server/page";
import { questions } from "@/server/questions";
export const metadata = { title: "Aide" };
export default async function Page() {
  const { t, lang } = await i18n();
  return (
    <>
      <PageTitle back="/" backLabel={t("Accueil", "Home")} title={t("Questions fréquentes", "Common questions")} />
      <Card><Questions items={await questions(t, lang)} /></Card>
      <div className="mt-5 grid"><ButtonLink href="/inscription">{t("Créer mon compte", "Create my account")}</ButtonLink></div>
    </>
  );
}
