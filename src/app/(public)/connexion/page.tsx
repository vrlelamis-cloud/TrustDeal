import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { PageTitle } from "@/components/ui";
import { smsAvailable } from "@/server/notify/outbox";
import { currentUser, i18n, safeNext } from "@/server/page";
export const metadata = { title: "Connexion" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  const { t } = await i18n();
  return <><PageTitle title={t("Connecte-toi", "Log in")} /><LoginForm next={next} sms={smsAvailable()} /></>;
}
