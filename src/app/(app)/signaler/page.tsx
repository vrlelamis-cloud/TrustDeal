import { ReportForm } from "@/components/account-forms";
import { PageTitle } from "@/components/ui";
import { isUuid } from "@/server/api";
import { i18n, requireUser } from "@/server/page";
export const metadata = { title: "Signalement" };
export default async function Page({ searchParams }: { searchParams: Promise<{ transaction?: string; motif?: string }> }) {
  await requireUser();
  const q = await searchParams;
  const { t } = await i18n();
  const tx = typeof q.transaction === "string" && isUuid(q.transaction) ? q.transaction : undefined, score = q.motif === "score";
  return <><PageTitle back={tx ? `/transactions/${tx}` : score ? "/trustscore" : "/profil"} backLabel={t("Retour", "Back")} title={score ? t("Contester mon TrustScore", "Correct my TrustScore") : t("Faire un signalement", "Make a report")}>{t("Ton message est lu par l'équipe, pas par l'autre personne.", "Your message is read by the team, not by the other person.")}</PageTitle><ReportForm transactionId={tx} score={score} /></>;
}
