import { ResetForm } from "@/components/auth-forms";
import { ButtonLink, Notice, PageTitle } from "@/components/ui";
import { i18n } from "@/server/page";
export const metadata = { title: "Nouveau mot de passe" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await i18n();
  return <><PageTitle title={t("Nouveau mot de passe", "New password")} />{typeof token === "string" ? <ResetForm token={token} /> : <div className="grid gap-4"><Notice tone="red">{t("Ce lien est incomplet.", "This link is incomplete.")}</Notice><ButtonLink href="/mot-de-passe-oublie">{t("Demander un lien", "Request a link")}</ButtonLink></div>}</>;
}
