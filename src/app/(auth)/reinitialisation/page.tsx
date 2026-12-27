import { BadLink, ResetForm } from "@/components/auth-forms";
import { ButtonLink } from "@/components/ui";
import { i18n } from "@/server/page";
export const metadata = { title: "Nouveau mot de passe" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await i18n();
  if (typeof token === "string") return <ResetForm token={token} />;
  return <BadLink title={t("Nouveau mot de passe", "New password")} action={<ButtonLink href="/mot-de-passe-oublie">{t("Demander un lien", "Request a link")}</ButtonLink>} />;
}
