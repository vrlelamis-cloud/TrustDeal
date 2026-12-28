import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AcceptInvitation } from "@/components/deal-actions";
import { Breakdown, Photo, ScoreBadge } from "@/components/deal";
import { Logo } from "@/components/logo";
import { DealHeader } from "@/components/deal-header";
import { LangSwitch, ThemeToggle } from "@/components/prefs";
import { buttonClass, ButtonLink, Empty, Notice, Rows, Section } from "@/components/ui";
import { formatDate, formatDateTime, formatXaf } from "@/lib/format";
import { CATEGORY, DELIVERY, PAY_TIMING, pick } from "@/lib/labels";
import { AppError } from "@/lib/errors";
import { currentUser, i18n, load } from "@/server/page";
import { getInvitation } from "@/server/services/transactions";

type P = { params: Promise<{ token: string }> };
/** Aperçu affiché par WhatsApp : produit et prix, rien de privé. */
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const base: Metadata = { title: "TrustDeal Link", robots: { index: false } };
  try {
    const { deal } = await getInvitation((await params).token, null);
    if (!deal) return base;
    const title = `${deal.product}, ${formatXaf(deal.priceXaf)}`;
    const description = deal.payTiming ? "Vois le produit, le prix et les conditions avant de dire oui." : "Achat protégé avec TrustDeal. Vois le produit et les conditions.";
    return { ...base, title, description, openGraph: { title, description, siteName: "TrustDeal" }, twitter: { card: "summary_large_image" } }; // image : opengraph-image.tsx
  } catch (e) { if (e instanceof AppError) return base; throw e; }
}

export default async function Page({ params }: P) {
  const { token } = await params;
  const user = await currentUser();
  const { t, lang } = await i18n();
  const inv = await load(getInvitation(token, user));
  if (inv.role === "BUYER" || (inv.role === "SELLER" && inv.state === "ACCEPTED")) redirect(`/transactions/${inv.transactionId}`);
  const d = inv.deal;
  const mine = inv.role === "SELLER";
  return (
    <div className={`mx-auto max-w-xl px-4 pb-12 ${d ? "lg:max-w-6xl lg:px-8" : ""}`}>
      <header className="@container flex h-16 items-center justify-between lg:h-20"><Logo /><div className="flex items-center gap-1">{!user && <LangSwitch />}<ThemeToggle />{user && <ButtonLink href="/accueil" variant="ghost">{t("Accueil", "Home")}</ButtonLink>}</div></header>
      {!d ? (
        <main id="contenu" className="pt-8">
          <Empty heading="h1" title={inv.state === "ACCEPTED" ? t("Un acheteur a déjà accepté", "A buyer has already accepted") : t("Ce lien n'est plus valable", "This link is no longer valid")}
            action={inv.transactionId ? <ButtonLink href={`/transactions/${inv.transactionId}`}>{t("Ouvrir ma transaction", "Open my deal")}</ButtonLink> : inv.state === "ACCEPTED" && !user ? <ButtonLink href={`/connexion?next=/t/${token}`}>{t("Se connecter", "Log in")}</ButtonLink> : undefined}>
            {inv.state === "ACCEPTED" ? t("Si c'est toi, connecte-toi pour suivre la transaction.", "If that was you, log in to follow the deal.") : t("Demande un nouveau lien au vendeur.", "Ask the seller for a new link.")}
          </Empty>
        </main>
      ) : (
        /* Téléphone : une colonne, l'action reste en bas de l'écran, et le sceau vient juste après le produit, car « où va mon argent ? » est la première
           question. Ordinateur : le prix et l'action restent à côté du produit. Seul l'ordre visuel change : rien n'est cliquable dans les blocs déplacés. */
        <main id="contenu" className="as-buyer flex flex-col gap-8 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-14">
          <div className="contents lg:grid lg:min-w-0 lg:gap-8">
            <div className="-order-5">
              {d.photoIds.length > 0 && (
                <div className="mb-5 flex snap-x gap-2 overflow-x-auto max-sm:-mx-4 max-sm:px-4">
                  {d.photoIds.map((id, i) => <Photo key={id} id={id} token={token} first={i === 0} alt={`${d.product}, photo ${i + 1}`} className={`aspect-[4/3] shrink-0 snap-center rounded-sheet ${d.photoIds.length > 1 ? "w-[88%]" : "w-full"}`} />)}
                </div>
              )}
              <h1 className="text-3xl">{d.product}</h1>
              <p className="amount mt-1 text-3xl">{formatXaf(d.priceXaf, lang)}</p>
              <p className="mt-3 max-w-prose whitespace-pre-line">{d.description}</p>
            </div>
            <Section title={t("Le vendeur", "The seller")} className="-order-3 lg:order-none">
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-bold">{d.seller.name}</p><ScoreBadge score={d.seller.score} /></div>
              <p className="mt-1 text-soft">{d.seller.identityVerified ? t("Identité contrôlée par l'équipe", "Identity reviewed by the team") : t("Identité non contrôlée", "Identity not reviewed")}. {t("Ventes et achats terminés :", "Completed deals:")} {d.seller.deals}. {t("Inscrit depuis le", "Member since")} {formatDate(d.seller.since, lang)}.</p>
              <p className="mt-2 text-soft">{t("Le TrustScore compte les ventes terminées, les avis et les vérifications. C'est un repère, pas une garantie.", "The TrustScore counts completed deals, reviews and verifications. It is a guide, not a guarantee.")}</p>
            </Section>
            <Section title={t("Livraison et conditions", "Delivery and terms")} className="-order-2 lg:order-none">
              <Rows items={[[t("Catégorie", "Category"), pick(CATEGORY[d.category], lang)], [t("Trajet", "Route"), `${d.sellerCity} ${t("vers", "to")} ${d.deliveryCity}`], [t("Livraison", "Delivery"), pick(DELIVERY[d.deliveryMethod], lang)], ...(d.payTiming ? [[t("Paiement", "Payment"), pick(PAY_TIMING[d.payTiming], lang)] as [string, string]] : []), [t("Lien valable jusqu'au", "Link valid until"), formatDateTime(d.expiresAt, lang)]]} />
              <p className="mt-3 font-semibold">{t("Conditions de réception", "Conditions on delivery")}</p>
              <p className="whitespace-pre-line text-soft">{d.receiptConditions}</p>
            </Section>
          </div>
          <div className="contents lg:sticky lg:top-6 lg:grid lg:gap-6">
            <Section title={t("Ce que tu paies", "What you pay")} className="-order-1 lg:order-none">
              <Breakdown a={d} lang={lang} t={t} view="BUYER" />
            </Section>
            <div className="-order-4 lg:order-last"><DealHeader seed={d.reference} status="AWAITING_BUYER" timing={d.payTiming} t={t} amount={formatXaf(d.totalPaidXaf, lang)} buyer={mine ? null : { name: t("Ta moitié", "Your half") }} seller={{ name: d.seller.name, you: mine }}
              next={d.payTiming === "ON_DELIVERY" ? t("Tu paies le vendeur après avoir vérifié le produit.", "You pay the seller after checking the item.") : d.payTiming ? t("Le vendeur demande à être payé avant l'envoi. L'argent va directement chez lui : TrustDeal ne pourra pas te le rendre.", "The seller asks to be paid before shipping. The money goes straight to them: TrustDeal cannot return it.") : t("Quand tu paies, le partenaire garde la somme. Le vendeur est payé après ta confirmation.", "When you pay, the partner holds the amount. The seller is paid after you confirm.")} /></div>
            {mine ? (
              <Notice title={t("C'est ta transaction", "This is your deal")}>{t("Voici ce que voit ton acheteur.", "This is what your buyer sees.")} <a className="font-bold underline" href={`/transactions/${inv.transactionId}`}>{t("Retour aux détails", "Back to details")}</a></Notice>
            ) : user ? (
              user.emailVerifiedAt ? (
                <>
                  <div className={`${DOCK} flex items-center justify-between gap-3 lg:hidden`}>
                    <Total label={t("Total à payer", "Total to pay")} amount={formatXaf(d.totalPaidXaf, lang)} />
                    <a href="#accord" className={buttonClass("primary", "shrink-0")}>{t("Lire et accepter", "Read and accept")}</a>
                  </div>
                  <div id="accord" className="scroll-mt-4"><AcceptInvitation token={token} /></div>
                </>
              ) : <Notice tone="amber" title={t("Confirme d'abord ton email", "Confirm your email first")}><a className="font-bold underline" href="/profil">{t("Ouvrir mon profil", "Open my profile")}</a></Notice>
            ) : (
              <>
                <div className={`${DOCK} grid gap-2 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0`}>
                  <div className="flex lg:hidden"><Total label={t("Total à payer", "Total to pay")} amount={formatXaf(d.totalPaidXaf, lang)} /></div>
                  <ButtonLink href={`/inscription?next=/t/${token}`}>{t("Créer un compte pour acheter", "Create an account to buy")}</ButtonLink>
                </div>
                <Link href={`/connexion?next=/t/${token}`} className="-mt-5 inline-flex min-h-11 items-center justify-center font-semibold underline underline-offset-4 lg:-mt-3">{t("J'ai déjà un compte", "I already have an account")}</Link>
              </>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
/** Barre d'action du téléphone : collée au bas de l'écran, puis à sa place en fin de page. */
const DOCK = "sticky bottom-0 z-10 -mx-4 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]";
const Total = ({ label, amount }: { label: string; amount: string }) => <p className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3"><span className="text-soft">{label}</span><span className="amount text-xl">{amount}</span></p>;
