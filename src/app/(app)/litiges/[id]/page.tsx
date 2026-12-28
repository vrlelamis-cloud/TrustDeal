import { DisputeReply } from "@/components/deal-actions";
import { DisputeView } from "@/components/dispute-view";
import { whereIsTheMoney } from "@/components/deal-header";
import { DealSeal } from "@/components/seal";
import { ButtonLink, Notice, PageTitle, Section } from "@/components/ui";
import { i18n, load, requireUser } from "@/server/page";
import { getDispute } from "@/server/services/disputes";

export const metadata = { title: "Litige" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/litiges/${id}`);
  const { t, lang } = await i18n();
  const d = await load(getDispute(user, id));
  return (
    <div className="grid gap-7">
      <PageTitle back="/litiges" backLabel={t("Litiges", "Disputes")} title={d.transaction.product} />
      <div className="-mt-4 flex items-center gap-4"><DealSeal seed={d.transaction.reference} status={d.transaction.status} timing={d.transaction.payTiming} mini className="size-20 shrink-0" /><p className="min-w-0"><b className="block">{t("Où est l'argent ?", "Where is the money?")}</b>{whereIsTheMoney(d.transaction.status, t, d.transaction.payTiming)}</p></div>
      {d.status === "INFO_REQUIRED" && <Notice tone="amber" title={t("L'équipe a besoin d'informations", "The team needs information")}>{t("Réponds ci-dessous pour faire avancer le dossier.", "Reply below to move the case forward.")}</Notice>}
      <DisputeView d={d} lang={lang} t={t} />
      {d.active && <Section title={t("Répondre", "Reply")}><div className="mt-4"><DisputeReply id={id} /></div></Section>}
      <ButtonLink variant="ghost" href={`/transactions/${d.transaction.id}`}>{t("Voir la transaction", "View the deal")}</ButtonLink>
    </div>
  );
}
