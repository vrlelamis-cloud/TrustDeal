import { BadLink, VerifyEmail } from "@/components/auth-forms";
import { i18n } from "@/server/page";
export const metadata = { title: "Vérification de l'email" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await i18n();
  return typeof token === "string" ? <VerifyEmail token={token} /> : <BadLink title={t("Vérification de ton email", "Email verification")} />;
}
