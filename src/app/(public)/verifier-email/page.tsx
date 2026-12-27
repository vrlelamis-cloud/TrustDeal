import { VerifyEmail } from "@/components/auth-forms";
import { Notice, PageTitle } from "@/components/ui";
import { i18n } from "@/server/page";
export const metadata = { title: "Vérification de l'email" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await i18n();
  return <><PageTitle title={t("Vérification de ton email", "Email verification")} />{typeof token === "string" ? <VerifyEmail token={token} /> : <Notice tone="red">{t("Ce lien est incomplet.", "This link is incomplete.")}</Notice>}</>;
}
