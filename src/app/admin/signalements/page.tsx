import { ReasonAction } from "@/components/admin-ui";
import { Card, Empty, PageTitle, Pager, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { pick, REPORT_REASON, REPORT_STATUS } from "@/lib/labels";
import { i18n, pageParam, requireAdmin } from "@/server/page";
import { listReports } from "@/server/services/admin";
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin("REPORTS_MANAGE");
  const { t, lang } = await i18n();
  const r = await listReports(pageParam((await searchParams).page));
  return <><PageTitle title={`${t("Signalements", "Reports")} (${r.total})`} />
    {r.items.length ? <ul className="grid gap-3 md:grid-cols-2">{r.items.map((x) => <li key={x.id}><Card className="grid gap-2"><p className="flex items-center justify-between gap-2"><b>{pick(REPORT_REASON[x.reason], lang)}</b><Pill tone={x.status === "OPEN" ? "red" : "grey"}>{pick(REPORT_STATUS[x.status], lang)}</Pill></p><p className="text-[0.95rem] text-soft">{t("De", "From")} {x.reporter.firstName} {x.reporter.lastName}{x.reported && x.reported.id !== x.reporter.id && `, ${t("contre", "against")} ${x.reported.firstName} ${x.reported.lastName}`}{x.transaction && `, ${x.transaction.reference}`}. {formatDateTime(x.createdAt, lang)}</p><p className="whitespace-pre-line">{x.description}</p>{x.resolution && <p className="rounded-xl bg-sunken px-3.5 py-2.5">{x.resolution}</p>}{x.status === "OPEN" && <ReasonAction open={t("Traiter", "Handle")} path={`/admin/reports/${x.id}`} options={[{ label: t("Marquer comme traité", "Mark as handled"), body: { status: "REVIEWED" } }, { label: t("Classer sans suite", "Dismiss"), body: { status: "DISMISSED" }, variant: "secondary" }]} />}</Card></li>)}</ul> : <Empty title={t("Aucun signalement", "No reports")} />}
    <Pager page={r.page} pages={r.pages} href={(p) => `/admin/signalements?page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} /></>;
}
