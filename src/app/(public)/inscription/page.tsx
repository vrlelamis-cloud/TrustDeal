import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth-forms";
import { PageTitle } from "@/components/ui";
import { currentUser, i18n, safeNext } from "@/server/page";
export const metadata = { title: "Inscription" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  const { t } = await i18n();
  return <><PageTitle title={t("Crée ton compte", "Create your account")}>{t("Le même compte sert à acheter et à vendre.", "One account to buy and sell.")}</PageTitle><RegisterForm next={next} /></>;
}
