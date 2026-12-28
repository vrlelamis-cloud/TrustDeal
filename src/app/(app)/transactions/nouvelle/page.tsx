import { CreateDeal } from "@/components/deal-actions";
import { ButtonLink, Empty, PageTitle } from "@/components/ui";
import { isDirectMode } from "@/lib/env";
import { i18n, requireUser } from "@/server/page";
import { getSettings } from "@/server/settings";

export const metadata = { title: "Nouvelle transaction" };
export default async function Page() {
  const user = await requireUser();
  const { t } = await i18n();
  const s = await getSettings();
  return (
    <>
      <PageTitle title={t("Nouvelle transaction", "New deal")}>{t("Tu vends. À la fin, tu auras un lien à envoyer à l'acheteur.", "You are selling. At the end, you get a link to send to the buyer.")}</PageTitle>
      {user.emailVerifiedAt ? <CreateDeal direct={isDirectMode()} commissionBps={s.commissionBps} defaultFeePayer={s.defaultFeePayer} city={user.city ?? ""} />
        : <Empty title={t("Confirme d'abord ton email", "Confirm your email first")} action={<ButtonLink href="/profil">{t("Ouvrir mon profil", "Open my profile")}</ButtonLink>}>{t("C'est ce qui protège les deux parties.", "This protects both parties.")}</Empty>}
    </>
  );
}
