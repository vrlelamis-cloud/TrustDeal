import { DisputeReply } from "@/components/deal-actions";
import { DisputeView } from "@/components/dispute-view";
import { ButtonLink, Card, Notice, PageTitle } from "@/components/ui";
import { i18n, load, requireUser } from "@/server/page";
import { getDispute } from "@/server/services/disputes";

export const metadata = { title: "Litige" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/litiges/${id}`);
  const { t, lang } = await i18n();
  const d = await load(getDispute(user, id));
  return (
    <div className="grid gap-4">
      <PageTitle back="/litiges" backLabel={t("Litiges", "Disputes")} title={d.transaction.product} />
      {d.status === "INFO_REQUIRED" && <Notice tone="amber" title={t("L'équipe a besoin d'informations", "The team needs information")}>{t("Réponds ci-dessous pour faire avancer le dossier.", "Reply below to move the case forward.")}</Notice>}
      <DisputeView d={d} lang={lang} t={t} />
      {d.active && <Card><DisputeReply id={id} /></Card>}
      <ButtonLink variant="ghost" href={`/transactions/${d.transaction.id}`}>{t("Voir la transaction", "View the deal")}</ButtonLink>
    </div>
  );
}
