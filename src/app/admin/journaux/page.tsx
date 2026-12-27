import { Table } from "@/components/table";
import { PageTitle, Pager } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { i18n, pageParam, requireAdmin } from "@/server/page";
import { listAudit } from "@/server/services/admin";
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin("AUDIT_READ");
  const { t, lang } = await i18n();
  const r = await listAudit(pageParam((await searchParams).page));
  return <><PageTitle title={`${t("Journaux d'audit", "Audit logs")} (${r.total})`}>{t("La base refuse toute modification ou suppression de ces lignes.", "The database refuses any change or deletion of these rows.")}</PageTitle>
    <Table empty={t("Aucun événement.", "No events.")} head={["Date", "Action", t("Auteur", "Actor"), t("Élément", "Target"), t("Détails", "Details")]} rows={r.items.map((a) => ({ key: a.id, cells: [<span key="d" className="whitespace-nowrap">{formatDateTime(a.createdAt, lang)}</span>, <b key="a">{a.action}</b>, <span key="u" className="text-sm">{a.actorType}<span className="block text-soft">{a.actorId?.slice(0, 8)}</span></span>, <span key="t" className="text-sm">{a.targetType}<span className="block text-soft">{a.targetId?.slice(0, 8)}</span></span>, <span key="m" className="text-sm break-all">{a.metadata ? JSON.stringify(a.metadata) : ""}</span>] }))} />
    <Pager page={r.page} pages={r.pages} href={(p) => `/admin/journaux?page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} /></>;
}
