import { ReasonAction, ResolveForm } from "@/components/admin-ui";
import { DisputeView } from "@/components/dispute-view";
import { Card, Notice, PageTitle, Rows } from "@/components/ui";
import { formatDateTime, formatXaf } from "@/lib/format";
import { DIRECT_METHOD, PAY_TIMING, PAYMENT_KIND, PAYMENT_STATUS, pick } from "@/lib/labels";
import { i18n, load, requireAdmin } from "@/server/page";
import { listAdminActions } from "@/server/services/admin";
import { getDispute } from "@/server/services/disputes";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("DISPUTES_MANAGE");
  const { id } = await params;
  const { t, lang } = await i18n();
  const d = await load(getDispute(admin, id, true));
  const actions = await listAdminActions("Dispute", id);
  const x = d.transaction;
  return (
    <div>
      <PageTitle back="/admin/litiges" backLabel={t("Litiges", "Disputes")} title={x.product} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid gap-4"><DisputeView d={d} lang={lang} t={t} /></div>
        <div className="grid gap-4">
          <Card><h2 className="text-xl">{t("Ce qui était convenu", "What was agreed")}</h2><Rows items={[...(x.payTiming ? [[t("Montant convenu", "Agreed amount"), formatXaf(x.totalPaidXaf, lang)], [t("Paiement convenu", "Agreed payment"), pick(PAY_TIMING[x.payTiming], lang)], [t("Déclaré par l'acheteur", "Declared by the buyer"), x.declaredMethod ? `${pick(DIRECT_METHOD[x.declaredMethod], lang)}${x.declaredRef ? `, ${x.declaredRef}` : ""}` : t("rien", "nothing")], [t("Confirmé par le vendeur", "Confirmed by the seller"), x.sellerPaidAt ? formatDateTime(x.sellerPaidAt, lang) : t("non", "no")]] as [string, string][] : [[t("Payé par l'acheteur", "Paid by the buyer"), formatXaf(x.totalPaidXaf, lang)], [t("Net vendeur", "Seller net"), formatXaf(x.sellerNetXaf, lang)]] as [string, string][]), [t("Expédié le", "Shipped"), x.shippedAt ? formatDateTime(x.shippedAt, lang) : t("non expédié", "not shipped")], [t("Transporteur", "Carrier"), x.carrier ?? t("aucun", "none")], [t("Suivi", "Tracking"), x.trackingNumber ?? t("aucun", "none")]]} /><p className="mt-3 font-semibold">Description</p><p className="text-soft">{x.description}</p><p className="mt-2 font-semibold">{t("Conditions de réception", "Conditions on delivery")}</p><p className="text-soft">{x.receiptConditions}</p></Card>
          {x.outflow.map((p) => <Notice key={p.id} tone={p.status === "CONFIRMED" ? "green" : p.status === "FAILED" ? "red" : "amber"}>{pick(PAYMENT_KIND[p.kind], lang)} : {pick(PAYMENT_STATUS[p.status], lang).toLowerCase()}</Notice>)}
          {d.active && <><Card><h2 className="mb-3 text-xl">{t("Faire avancer le dossier", "Move the case forward")}</h2><ReasonAction field="message" path={`/admin/disputes/${id}/status`} options={[{ label: t("Demander des informations", "Request information"), body: { status: "INFO_REQUIRED" } }, { label: t("Mettre à l'examen", "Put under review"), body: { status: "UNDER_REVIEW" }, variant: "secondary" }]} /></Card>
            <Card><h2 className="mb-3 text-xl">{t("Trancher", "Decide")}</h2><ResolveForm direct={!!x.payTiming} id={id} seller={`${x.seller}, ${formatXaf(x.sellerNetXaf, lang)}`} buyer={`${x.buyer}, ${formatXaf(x.totalPaidXaf, lang)}`} /></Card></>}
          <Card><h2 className="text-xl">{t("Décisions enregistrées", "Recorded decisions")}</h2><p className="text-[0.95rem] text-soft">{t("Cet historique ne peut être ni modifié ni effacé.", "This history cannot be changed or deleted.")}</p><ul className="divide-y divide-line">{actions.map((a) => <li key={a.id} className="py-2.5"><b>{a.action}</b><p>{a.reason}</p><p className="text-sm text-soft">{a.admin.firstName} {a.admin.lastName}, {formatDateTime(a.createdAt, lang)}</p></li>)}</ul>{!actions.length && <p className="mt-2">{t("Aucune pour le moment.", "None yet.")}</p>}</Card>
        </div>
      </div>
    </div>
  );
}
