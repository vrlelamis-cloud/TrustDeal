import Link from "next/link";
import { SearchBox, Table } from "@/components/table";
import { PageTitle, Pager, StatusPill } from "@/components/ui";
import { formatDate, formatXaf } from "@/lib/format";
import { i18n, pageParam, requireAdmin } from "@/server/page";
import { listAllTransactions } from "@/server/services/admin";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin("TRANSACTIONS_READ");
  const { t, lang } = await i18n();
  const sp = await searchParams, q = String(sp.q ?? "").slice(0, 80);
  const r = await listAllTransactions(q, pageParam(sp.page));
  return <><PageTitle title={`Transactions (${r.total})`} /><SearchBox q={q} label={t("Référence ou produit", "Reference or item")} button={t("Chercher", "Search")} />
    <Table empty={t("Aucune transaction trouvée.", "No deals found.")} head={[t("Transaction", "Deal"), t("Statut", "Status"), t("Parties", "Parties"), t("Total payé", "Total paid"), t("Commission", "Fee"), "Date"]} rows={r.items.map((d) => ({ key: d.id, cells: [
      <Link key="l" href={`/admin/transactions/${d.id}`} className="font-bold text-primary-strong underline">{d.product.name}<span className="block text-sm font-normal text-soft">{d.reference}</span></Link>, <StatusPill key="s" status={d.status} lang={lang} direct={!!d.payTiming} />,
      <span key="p">{d.seller.firstName} {d.seller.lastName}<br />{d.buyer ? `${d.buyer.firstName} ${d.buyer.lastName}` : <span className="text-soft">{t("sans acheteur", "no buyer")}</span>}</span>, <span key="t" className="amount">{formatXaf(d.totalPaidXaf, lang)}</span>, <span key="c" className="amount">{formatXaf(d.commissionXaf, lang)}</span>, formatDate(d.createdAt, lang)] }))} />
    <Pager page={r.page} pages={r.pages} href={(p) => `/admin/transactions?q=${encodeURIComponent(q)}&page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} /></>;
}
