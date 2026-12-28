import Link from "next/link";
import { notFound } from "next/navigation";
import { Breakdown } from "@/components/deal";
import { Card, PageTitle, Rows, StatusPill } from "@/components/ui";
import { formatDateTime, formatXaf } from "@/lib/format";
import { PAYMENT_KIND, PAYMENT_STATUS, pick, STATUS } from "@/lib/labels";
import { isUuid } from "@/server/api";
import { i18n, load, requireAdmin } from "@/server/page";
import { getAdminTransaction } from "@/server/services/admin";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("TRANSACTIONS_READ");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { t, lang } = await i18n();
  const d = await load(getAdminTransaction(id));
  return (
    <div className="grid gap-4">
      <PageTitle back="/admin/transactions" backLabel="Transactions" title={d.product.name}>{d.reference}</PageTitle>
      <div><StatusPill status={d.status} lang={lang} direct={!!d.payTiming} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><h2 className="text-xl">{t("Montants", "Amounts")}</h2><Breakdown a={d} lang={lang} t={t} view="ALL" /></Card>
        <Card><h2 className="text-xl">{t("Parties et livraison", "Parties and delivery")}</h2><Rows items={[[t("Vendeur", "Seller"), `${d.seller.firstName} ${d.seller.lastName}`], [t("Acheteur", "Buyer"), d.buyer ? `${d.buyer.firstName} ${d.buyer.lastName}` : t("aucun", "none")], [t("Trajet", "Route"), `${d.sellerCity} ${t("vers", "to")} ${d.deliveryCity}`], [t("Transporteur", "Carrier"), d.delivery?.carrier ?? t("non expédié", "not shipped")], [t("Suivi", "Tracking"), d.delivery?.trackingNumber ?? t("aucun", "none")], [t("Signalements", "Reports"), d.reports.length]]} />{d.disputes.map((x) => <Link key={x.id} href={`/admin/litiges/${x.id}`} className="block font-semibold text-primary-strong underline">{t("Litige", "Dispute")} {x.reference}</Link>)}</Card>
      </div>
      <Card><h2 className="text-xl">{t("Opérations", "Operations")}</h2><ul className="divide-y divide-line">{d.payments.map((p) => <li key={p.id} className="py-3"><p className="flex justify-between gap-3 font-semibold"><span>{pick(PAYMENT_KIND[p.kind], lang)}, {pick(PAYMENT_STATUS[p.status], lang).toLowerCase()}</span><span className="amount">{formatXaf(p.amountXaf, lang)}</span></p><p className="text-sm break-all text-soft">{p.provider} {p.providerRef}, {p.events.length} webhook(s){p.failureReason && `. ${p.failureReason}`}</p></li>)}</ul>{!d.payments.length && <p className="text-soft">{t("Aucune opération.", "No operations.")}</p>}</Card>
      <Card><h2 className="text-xl">{t("Événements", "Events")}</h2><ul className="divide-y divide-line">{d.events.map((e) => <li key={e.id} className="py-2.5"><b>{pick(STATUS[e.toStatus], lang)}</b> <span className="text-soft">{e.actorType}, {formatDateTime(e.createdAt, lang)}{e.note && `. ${e.note}`}</span></li>)}</ul></Card>
    </div>
  );
}
