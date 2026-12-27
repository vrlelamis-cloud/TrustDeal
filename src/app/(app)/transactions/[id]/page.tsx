import Link from "next/link";
import { CancelDeal, ReviewForm, ShareLink } from "@/components/deal-actions";
import { Breakdown, Photo, ScoreBadge } from "@/components/deal";
import { MoneyTrack } from "@/components/money-track";
import { NextStep } from "@/components/next-step";
import { EventLog, Timeline } from "@/components/timeline";
import { ButtonLink, Card, Notice, PageTitle, Rows, StatusPill } from "@/components/ui";
import { formatDate, formatDateTime, formatXaf } from "@/lib/format";
import { CATEGORY, DELIVERY, METHOD, PAYMENT_KIND, PAYMENT_STATUS, pick } from "@/lib/labels";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Détails de la transaction" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nouveau?: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}`);
  const { t, lang } = await i18n();
  const d = await load(getTransaction(user, id));
  const you = t("toi", "you");
  const canDispute = d.status === "SHIPMENT_AUTHORIZED" || d.status === "SHIPPED";
  const canCancel = d.status === "AWAITING_PAYMENT" || (d.status === "AWAITING_BUYER" && d.role === "SELLER");
  const old = d.disputes.filter((x) => d.status !== "DISPUTED" || x !== d.disputes[0]);
  return (
    <div className="wide grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-6">
      <div className="lg:col-span-2">
        <PageTitle back="/transactions" backLabel={t("Transactions", "Deals")} title={d.product.name} />
        <div className="-mt-2 flex flex-wrap items-center gap-2"><StatusPill status={d.status} lang={lang} /><span className="text-soft">{d.reference}</span></div>
      </div>
      <div className="grid min-w-0 gap-4">
      {(await searchParams).nouveau && d.status === "AWAITING_BUYER" && <Notice tone="green" title={t("Transaction créée", "Deal created")} />}
      <MoneyTrack status={d.status} t={t} amount={formatXaf(d.totalPaidXaf, lang)} />
      {/* Avant l'arrivée de l'acheteur, l'étape à faire et le lien ne font qu'une carte */}
      {!(d.invitation && d.status === "AWAITING_BUYER") && <NextStep d={d} t={t} />}
      {d.invitation && d.status === "AWAITING_BUYER" && <ShareLink id={d.id} url={d.invitation.url} status={d.invitation.status} product={d.product.name} price={formatXaf(d.priceXaf, lang)} expires={formatDateTime(d.invitation.expiresAt, lang)} />}
      {d.status === "PAYOUT_CONFIRMED" && d.role === "BUYER" && !d.review && <ReviewForm id={d.id} seller={d.seller} />}
      {d.review && <Notice tone="green" title={`${t("Avis de l'acheteur :", "Buyer review:")} ${d.review.rating}/5`}>{d.review.comment}</Notice>}
      <Card><h2 className="mb-4 text-xl">{t("Suivi", "Progress")}</h2><Timeline d={d} lang={lang} t={t} /><EventLog d={d} lang={lang} t={t} /></Card>
      </div>
      <div className="grid min-w-0 gap-4">
      <Card>
        <h2 className="text-xl">{t("Montants", "Amounts")}</h2>
        <Breakdown a={d} lang={lang} t={t} view="ALL" />
        {d.payments.length > 0 && <div className="mt-2 border-t border-line pt-3"><h3 className="text-lg">{t("Opérations", "Operations")}</h3><ul className="divide-y divide-line">{d.payments.map((p) => (
          <li key={p.id} className="py-2.5"><p className="flex justify-between gap-3 font-semibold"><span>{pick(PAYMENT_KIND[p.kind], lang)}</span><span className="amount">{formatXaf(p.amountXaf, lang)}</span></p><p className="text-[0.95rem] break-all text-soft">{pick(PAYMENT_STATUS[p.status], lang)}{p.method && `, ${pick(METHOD[p.method], lang)}`}{p.isSandbox && `, ${t("simulation", "simulation")}`}. {p.providerRef && `${t("Réf.", "Ref.")} ${p.providerRef}`}</p></li>))}</ul></div>}
      </Card>
      <Card>
        <h2 className="text-xl">{t("Personnes", "People")}</h2>
        <Rows items={[[t("Vendeur", "Seller"), d.role === "SELLER" ? you : d.seller], [t("Acheteur", "Buyer"), d.role === "BUYER" ? you : (d.buyer ?? t("pas encore", "none yet"))]]} />
        {d.otherScore !== null && <div className="mt-2"><ScoreBadge score={d.otherScore} /></div>}
      </Card>
      <Card>
        <h2 className="text-xl">{t("Produit et livraison", "Item and delivery")}</h2>
        {d.product.photos.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{d.product.photos.map((p, i) => <a key={p.id} href={`/api/v1/files/${p.id}`} target="_blank" className="shrink-0"><Photo id={p.id} alt={`${d.product.name}, photo ${i + 1}`} className="size-28 rounded-xl" /></a>)}</div>}
        <p className="mt-3 whitespace-pre-line">{d.product.description}</p>
        <Rows items={[[t("Catégorie", "Category"), pick(CATEGORY[d.product.category], lang)], [t("Trajet", "Route"), `${d.sellerCity} ${t("vers", "to")} ${d.deliveryCity}`], [t("Livraison", "Delivery"), pick(DELIVERY[d.deliveryMethod], lang)], [t("Créée le", "Created"), formatDate(d.createdAt, lang)]]} />
        <p className="mt-3 font-semibold">{t("Conditions de réception", "Conditions on delivery")}</p><p className="whitespace-pre-line text-soft">{d.receiptConditions}</p>
      </Card>
      {old.length > 0 && <Card><h2 className="text-xl">{t("Litiges passés", "Past disputes")}</h2><ul>{old.map((x) => <li key={x.id}><Link href={`/litiges/${x.id}`} className="inline-flex min-h-11 items-center font-semibold text-primary-strong underline">{x.reference}</Link></li>)}</ul></Card>}
      {canDispute && <ButtonLink variant="ghost" href={`/transactions/${d.id}/litige`}>{t("Signaler un problème", "Report a problem")}</ButtonLink>}
      {canCancel && <CancelDeal id={d.id} />}
      {d.buyer && <Link href={`/signaler?transaction=${d.id}`} className="inline-flex min-h-11 items-center justify-center text-soft underline">{t("Signaler cette personne à TrustDeal", "Report this person to TrustDeal")}</Link>}
      </div>
    </div>
  );
}
