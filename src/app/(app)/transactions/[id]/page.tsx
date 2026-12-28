import Link from "next/link";
import { CancelDeal, ReviewForm, ShareLink } from "@/components/deal-actions";
import { Breakdown, Photo, ScoreBadge } from "@/components/deal";
import { DealHeader } from "@/components/deal-header";
import { NextStep } from "@/components/next-step";
import { EventLog, Timeline } from "@/components/timeline";
import { ButtonLink, Notice, PageTitle, Rows, Section, StatusPill } from "@/components/ui";
import { formatDate, formatDateTime, formatXaf } from "@/lib/format";
import { DONE, canTransition } from "@/lib/status";
import { CATEGORY, DELIVERY, DIRECT_METHOD, PAY_TIMING, METHOD, PAYMENT_KIND, PAYMENT_STATUS, pick } from "@/lib/labels";
import { i18n, load, requireUser } from "@/server/page";
import { getTransaction } from "@/server/services/transactions";

export const metadata = { title: "Détails de la transaction" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nouveau?: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/transactions/${id}`);
  const { t, lang } = await i18n();
  const d = await load(getTransaction(user, id));
  const you = t("toi", "you");
  const canDispute = canTransition(d.status, "DISPUTED", d.role, d.payTiming), canCancel = canTransition(d.status, "CANCELLED", d.role, d.payTiming);
  const old = d.disputes.filter((x) => d.status !== "DISPUTED" || x !== d.disputes[0]);
  const seller = { name: d.seller, you: d.role === "SELLER" }, buyer = d.buyer ? { name: d.buyer, you: d.role === "BUYER" } : null;
  return (
    <div className={`${d.role === "BUYER" ? "as-buyer" : "as-seller"} wide grid gap-3 sm:gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-x-12`}>
      <div className="lg:col-span-2">
        <PageTitle back="/transactions" backLabel={t("Transactions", "Deals")} title={d.product.name} small />
        <div className="-mt-3 flex flex-wrap items-center gap-x-3 gap-y-1"><StatusPill status={d.status} lang={lang} direct={!!d.payTiming} /><span className="text-soft">{d.reference}</span></div>
      </div>
      <div className="grid min-w-0 gap-3 sm:gap-6">
        {(await searchParams).nouveau && d.status === "AWAITING_BUYER" && <Notice tone="green" title={t("Transaction créée", "Deal created")}>{t("Ce sceau n'appartient qu'à cette vente. L'acheteur en recevra l'autre moitié.", "This seal belongs to this deal only. The buyer will get the other half.")}</Notice>}
        <DealHeader seed={d.reference} status={d.status} timing={d.payTiming} t={t} amount={formatXaf(d.totalPaidXaf, lang)} buyer={buyer} seller={seller} />
        {/* Avant l'arrivée de l'acheteur, l'étape à faire et le lien ne font qu'un bloc */}
        {!(d.invitation && d.status === "AWAITING_BUYER") && <NextStep d={d} t={t} />}
        {d.invitation && d.status === "AWAITING_BUYER" && <ShareLink direct={!!d.payTiming} id={d.id} url={d.invitation.url} status={d.invitation.status} product={d.product.name} price={formatXaf(d.priceXaf, lang)} expires={formatDateTime(d.invitation.expiresAt, lang)} />}
        {DONE.includes(d.status) && d.role === "BUYER" && !d.review && <ReviewForm id={d.id} seller={d.seller} />}
        {d.review && <Notice tone="green" title={`${t("Avis de l'acheteur :", "Buyer review:")} ${d.review.rating}/5`}>{d.review.comment}</Notice>}
        <Section title={t("Suivi", "Progress")} className="mt-5 sm:mt-2"><div className="mt-4"><Timeline d={d} lang={lang} t={t} /></div><EventLog d={d} lang={lang} t={t} /></Section>
      </div>
      <div className="grid min-w-0 gap-8 max-lg:mt-5">
        <Section title={t("Montants", "Amounts")}>
          <Breakdown a={d} lang={lang} t={t} view="ALL" />
          {d.payTiming && <Rows items={[[t("Paiement", "Payment"), pick(PAY_TIMING[d.payTiming], lang)], ...(d.payTo ? [[t("Où payer", "Where to pay"), d.payTo] as [string, string]] : []), ...(d.declaredMethod ? [[t("Moyen déclaré", "Declared method"), `${pick(DIRECT_METHOD[d.declaredMethod], lang)}${d.declaredRef ? `, ${d.declaredRef}` : ""}`] as [string, string]] : [])]} />}
          {d.payments.length > 0 && <div className="mt-2 border-t border-line pt-3"><h3 className="text-lg">{t("Opérations", "Operations")}</h3><ul className="divide-y divide-line">{d.payments.map((p) => (
            <li key={p.id} className="py-2.5"><p className="flex flex-wrap justify-between gap-x-3 font-semibold"><span>{pick(PAYMENT_KIND[p.kind], lang)}</span><span className="amount">{formatXaf(p.amountXaf, lang)}</span></p><p className="text-[0.95rem] break-all text-soft">{pick(PAYMENT_STATUS[p.status], lang)}{p.method && `, ${pick(METHOD[p.method], lang)}`}{p.isSandbox && `, ${t("simulation", "simulation")}`}. {p.providerRef && `${t("Réf.", "Ref.")} ${p.providerRef}`}</p></li>))}</ul></div>}
        </Section>
        <Section title={t("Personnes", "People")}>
          <Rows items={[[t("Vendeur", "Seller"), d.role === "SELLER" ? you : d.seller], [t("Acheteur", "Buyer"), d.role === "BUYER" ? you : (d.buyer ?? t("pas encore", "none yet"))]]} />
          {d.otherScore !== null && <div className="mt-2"><ScoreBadge score={d.otherScore} /></div>}
        </Section>
        <Section title={t("Produit et livraison", "Item and delivery")}>
          {d.product.photos.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{d.product.photos.map((p, i) => <a key={p.id} href={`/api/v1/files/${p.id}`} target="_blank" className="shrink-0"><Photo id={p.id} alt={`${d.product.name}, photo ${i + 1}`} className="size-28 rounded-sheet" /></a>)}</div>}
          <p className="mt-3 whitespace-pre-line">{d.product.description}</p>
          <Rows items={[[t("Catégorie", "Category"), pick(CATEGORY[d.product.category], lang)], [t("Trajet", "Route"), `${d.sellerCity} ${t("vers", "to")} ${d.deliveryCity}`], [t("Livraison", "Delivery"), pick(DELIVERY[d.deliveryMethod], lang)], [t("Créée le", "Created"), formatDate(d.createdAt, lang)]]} />
          <p className="mt-3 font-semibold">{t("Conditions de réception", "Conditions on delivery")}</p><p className="whitespace-pre-line text-soft">{d.receiptConditions}</p>
        </Section>
        {old.length > 0 && <Section title={t("Litiges passés", "Past disputes")}><ul>{old.map((x) => <li key={x.id}><Link href={`/litiges/${x.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{x.reference}</Link></li>)}</ul></Section>}
        <div className="grid gap-3">
          {canDispute && <ButtonLink variant="ghost" href={`/transactions/${d.id}/litige`}>{t("Signaler un problème", "Report a problem")}</ButtonLink>}
          {canCancel && <CancelDeal id={d.id} refuse={d.status === "SHIPPED"} />}
          {d.buyer && <Link href={`/signaler?transaction=${d.id}`} className="inline-flex min-h-11 items-center justify-center text-soft underline underline-offset-4">{t("Signaler cette personne à TrustDeal", "Report this person to TrustDeal")}</Link>}
        </div>
      </div>
    </div>
  );
}
