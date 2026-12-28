import { ShipForm } from "@/components/deal-actions";
import { Parcel } from "@/components/exchange";
import { ButtonLink, Empty, Notice, PageTitle, Rows, Section } from "@/components/ui";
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
  const v = d.delivery, done = v?.receivedAt ? 100 : v ? 50 : 0;
  return (
    <div className={`${d.role === "BUYER" ? "as-buyer" : "as-seller"} grid gap-6`}>
      <PageTitle back={`/transactions/${id}`} backLabel={t("Transaction", "Deal")} title={t("Livraison", "Delivery")}>{d.product.name}</PageTitle>
      {/* Le colis va du vendeur (à gauche) à l'acheteur (à droite) : une avance connue, pas un suivi en direct */}
      <div className="-mt-2 border-t-2 border-ink pt-5">
        <div className="relative mx-7 h-14" aria-hidden><span className="absolute inset-x-0 top-1/2 h-0.5 bg-line" /><span className="absolute inset-x-0 top-1/2 h-0.5 origin-left bg-safe-ink" style={{ transform: `scaleX(${done / 100})` }} />
          <span className="absolute inset-y-0 -ml-7" style={{ left: `${done}%` }}><Parcel className="size-14" /></span></div>
        <div className="mt-2 flex justify-between gap-4"><p><span className="block text-soft">{t("Départ", "From")}</span><b className="text-lg">{d.sellerCity}</b></p><p className="text-right"><span className="block text-soft">{t("Arrivée", "To")}</span><b className="text-lg">{d.deliveryCity}</b></p></div>
      </div>
      {v ? (
        <Section title={t("Expédition", "Shipment")}>
          <Rows items={[[t("Mode", "Method"), pick(DELIVERY[v.method], lang)], [t("Transporteur", "Carrier"), v.carrier], [t("Numéro de suivi", "Tracking number"), v.trackingNumber ?? t("non fourni", "not provided")], [t("Expédié le", "Shipped"), formatDateTime(v.shippedAt, lang)], [t("Reçu le", "Received"), v.receivedAt ? formatDateTime(v.receivedAt, lang) : t("pas encore", "not yet")]]} />
          {v.note && <p className="mt-3 rounded-sheet bg-sunken px-3.5 py-3">{v.note}</p>}
          <p className="mt-3 text-[0.95rem] text-soft">{t("Ces informations sont déclarées par le vendeur. TrustDeal ne suit pas le colis chez le transporteur.", "This information is declared by the seller. TrustDeal does not track the parcel with the carrier.")}</p>
        </Section>
      ) : d.status === "SHIPMENT_AUTHORIZED" && d.role === "SELLER" ? (
        <Section title={t("Déclare l'envoi", "Declare the shipment")}><div className="mt-4"><ShipForm id={id} /></div></Section>
      ) : <Empty title={t("Pas encore expédié", "Not shipped yet")}>{d.status === "SHIPMENT_AUTHORIZED" ? d.payTiming ? t("Le vendeur doit livrer le produit.", "The seller must deliver the item.") : t("Le vendeur a été prévenu que le paiement est confirmé.", "The seller has been told that payment is confirmed.") : t("L'expédition commence après la confirmation du paiement.", "Shipping starts once payment is confirmed.")}</Empty>}
      {d.status === "DISPUTED" && <Notice tone="red">{t("Un litige est en cours. La réception ne peut pas être confirmée.", "A dispute is open. Delivery cannot be confirmed.")}</Notice>}
      {d.status === "SHIPPED" && d.role === "BUYER" && <ButtonLink href={`/transactions/${id}/reception`}>{t("J'ai reçu le produit", "I received the item")}</ButtonLink>}
      {(d.status === "SHIPPED" || d.status === "SHIPMENT_AUTHORIZED") && <ButtonLink variant="ghost" href={`/transactions/${id}/litige`}>{t("Signaler un problème", "Report a problem")}</ButtonLink>}
    </div>
  );
}
