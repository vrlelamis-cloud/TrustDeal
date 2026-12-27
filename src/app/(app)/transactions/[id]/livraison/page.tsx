import { ShipForm } from "@/components/deal-actions";
import { ButtonLink, Card, Empty, Notice, PageTitle, Rows } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { DELIVERY, pick } from "@/lib/labels";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Suivi de livraison" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}/livraison`);
  const { t, lang } = await i18n();
  const d = await load(getTransaction(user, id));
  const v = d.delivery;
  return (
    <div className="grid gap-4">
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Livraison", "Delivery")}>{d.product.name}</PageTitle>
      <Card className="flex items-center justify-between gap-3 text-center">
        <div className="flex-1"><p className="text-soft">{t("Départ", "From")}</p><p className="font-display text-xl font-bold">{d.sellerCity}</p></div>
        <div className="h-1 flex-1 rounded bg-sunken" aria-hidden><div className="h-1 rounded bg-safe" style={{ width: v?.receivedAt ? "100%" : v ? "50%" : "0%" }} /></div>
        <div className="flex-1"><p className="text-soft">{t("Arrivée", "To")}</p><p className="font-display text-xl font-bold">{d.deliveryCity}</p></div>
      </Card>
      {v ? (
        <Card>
          <Rows items={[[t("Mode", "Method"), pick(DELIVERY[v.method], lang)], [t("Transporteur", "Carrier"), v.carrier], [t("Numéro de suivi", "Tracking number"), v.trackingNumber ?? t("non fourni", "not provided")], [t("Expédié le", "Shipped"), formatDateTime(v.shippedAt, lang)], [t("Reçu le", "Received"), v.receivedAt ? formatDateTime(v.receivedAt, lang) : t("pas encore", "not yet")]]} />
          {v.note && <p className="mt-3 rounded-xl bg-sunken px-3.5 py-3">{v.note}</p>}
          <p className="mt-3 text-[0.95rem] text-soft">{t("Ces informations sont déclarées par le vendeur. TrustDeal ne suit pas le colis chez le transporteur.", "This information is declared by the seller. TrustDeal does not track the parcel with the carrier.")}</p>
        </Card>
      ) : d.status === "SHIPMENT_AUTHORIZED" && d.role === "SELLER" ? (
        <Card><h2 className="mb-4 text-xl">{t("Déclare l'envoi", "Declare the shipment")}</h2><ShipForm id={id} /></Card>
      ) : <Empty title={t("Pas encore expédié", "Not shipped yet")}>{d.status === "SHIPMENT_AUTHORIZED" ? t("Le vendeur a été prévenu que le paiement est confirmé.", "The seller has been told that payment is confirmed.") : t("L'expédition commence après la confirmation du paiement.", "Shipping starts once payment is confirmed.")}</Empty>}
      {d.status === "DISPUTED" && <Notice tone="red">{t("Un litige est en cours. La réception ne peut pas être confirmée.", "A dispute is open. Delivery cannot be confirmed.")}</Notice>}
      {d.status === "SHIPPED" && d.role === "BUYER" && <ButtonLink href={`/transactions/${id}/reception`}>{t("J'ai reçu le produit", "I received the item")}</ButtonLink>}
      {(d.status === "SHIPPED" || d.status === "SHIPMENT_AUTHORIZED") && <ButtonLink variant="ghost" href={`/transactions/${id}/litige`}>{t("Signaler un problème", "Report a problem")}</ButtonLink>}
    </div>
  );
}
