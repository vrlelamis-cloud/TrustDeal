import Link from "next/link";
import { ReasonAction } from "@/components/admin-ui";
import { Table } from "@/components/table";
import { PageTitle, Pager, Pill } from "@/components/ui";
import { formatDateTime, formatXaf } from "@/lib/format";
import { PAYMENT_KIND, PAYMENT_STATUS, pick } from "@/lib/labels";
import { i18n, pageParam, requireAdmin } from "@/server/page";
import { listPayments } from "@/server/services/admin";
const tone = { CREATED: "amber", PROCESSING: "amber", CONFIRMED: "green", FAILED: "red" } as const;
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const admin = await requireAdmin("PAYMENTS_READ");
  const { t, lang } = await i18n();
  const r = await listPayments(pageParam((await searchParams).page));
  return <><PageTitle title={`${t("Paiements", "Payments")} (${r.total})`}>{t("Un paiement ne se confirme jamais à la main. Seul un versement ou un remboursement échoué peut être relancé.", "A payment is never confirmed by hand. Only a failed payout or refund can be retried.")}</PageTitle>
    <Table empty={t("Aucun paiement.", "No payments.")} head={["Type", t("Statut", "Status"), t("Montant", "Amount"), t("Référence prestataire", "Provider reference"), "Transaction", "Date", "Action"]} rows={r.items.map((p) => ({ key: p.id, cells: [pick(PAYMENT_KIND[p.kind], lang), <Pill key="s" tone={tone[p.status]}>{pick(PAYMENT_STATUS[p.status], lang)}</Pill>, <span key="a" className="amount">{formatXaf(p.amountXaf, lang)}</span>, <span key="r" className="text-sm break-all">{p.providerRef}{p.isSandbox && <span className="block text-soft">{t("simulation", "simulation")}</span>}</span>, <Link key="t" href={`/admin/transactions/${p.transaction.id}`} className="font-semibold text-primary-strong underline">{p.transaction.reference}</Link>, formatDateTime(p.createdAt, lang),
      p.kind !== "COLLECTION" && p.status === "FAILED" && ["RECEIVED", "DISPUTED"].includes(p.transaction.status) && admin.permissions.includes("PAYMENTS_RETRY") ? <ReasonAction key="x" open={t("Relancer", "Retry")} path={`/admin/payments/${p.id}/retry`} options={[{ label: t("Relancer l'opération", "Retry operation") }]} /> : ""] }))} />
    <Pager page={r.page} pages={r.pages} href={(p) => `/admin/paiements?page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} /></>;
}
