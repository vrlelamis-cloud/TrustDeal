import Link from "next/link";
import { Table } from "@/components/table";
import { PageTitle, Pager, Pill } from "@/components/ui";
import { formatDate, formatXaf } from "@/lib/format";
import { DISPUTE_STATUS, pick, REASON } from "@/lib/labels";
import { i18n, pageParam, requireAdmin } from "@/server/page";
import { listAllDisputes } from "@/server/services/admin";
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin("DISPUTES_MANAGE");
  const { t, lang } = await i18n();
  const r = await listAllDisputes(pageParam((await searchParams).page));
  return <><PageTitle title={`${t("Litiges", "Disputes")} (${r.total})`}>{t("Les plus anciens non réglés en premier.", "Oldest unresolved first.")}</PageTitle>
    <Table empty={t("Aucun litige.", "No disputes.")} head={[t("Produit", "Item"), t("Motif", "Reason"), t("Statut", "Status"), t("Argent bloqué", "Money held"), t("Ouvert le", "Opened")]} rows={r.items.map((d) => ({ key: d.id, cells: [<Link key="l" href={`/admin/litiges/${d.id}`} className="font-bold text-primary-strong underline">{d.transaction.product.name}<span className="block text-sm font-normal text-soft">{d.reference}</span></Link>, pick(REASON[d.reason], lang), <Pill key="s" tone={d.status === "RESOLVED" || d.status === "CLOSED" ? "grey" : "red"}>{pick(DISPUTE_STATUS[d.status], lang)}</Pill>, <span key="a" className="amount">{formatXaf(d.transaction.totalPaidXaf, lang)}</span>, formatDate(d.createdAt, lang)] }))} />
    <Pager page={r.page} pages={r.pages} href={(p) => `/admin/litiges?page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} /></>;
}
