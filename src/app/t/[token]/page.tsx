import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AcceptInvitation } from "@/components/deal-actions";
import { Breakdown, Photo, ScoreBadge } from "@/components/deal";
import { Logo } from "@/components/logo";
import { MoneyTrack } from "@/components/money-track";
import { ThemeToggle } from "@/components/prefs";
import { ButtonLink, Card, Empty, Notice, Rows } from "@/components/ui";
import { formatDate, formatDateTime, formatXaf } from "@/lib/format";
import { CATEGORY, DELIVERY, pick } from "@/lib/labels";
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
    const description = "Achat protégé avec TrustDeal. Vois le produit et les conditions.";
    return { ...base, title, description, openGraph: { title, description, siteName: "TrustDeal", images: ["/icon-512.png"] } };
  } catch (e) { if (e instanceof AppError) return base; throw e; }
}

export default async function Page({ params }: P) {
  const { token } = await params;
  const user = await currentUser();
  const { t, lang } = await i18n();
  const inv = await load(getInvitation(token, user));
  if (inv.role === "BUYER" || (inv.role === "SELLER" && inv.state === "ACCEPTED")) redirect(`/transactions/${inv.transactionId}`);
  const d = inv.deal;
  return (
    <div className="mx-auto max-w-xl px-4 pb-12">
      <header className="flex items-center justify-between py-4"><Logo /><div className="flex items-center gap-2"><ThemeToggle />{user && <ButtonLink href="/accueil" variant="ghost">{t("Accueil", "Home")}</ButtonLink>}</div></header>
      {!d ? (
        <Empty title={inv.state === "ACCEPTED" ? t("Un acheteur a déjà accepté", "A buyer has already accepted") : t("Ce lien n'est plus valable", "This link is no longer valid")}
          action={inv.transactionId ? <ButtonLink href={`/transactions/${inv.transactionId}`}>{t("Ouvrir ma transaction", "Open my deal")}</ButtonLink> : undefined}>
          {inv.state === "ACCEPTED" ? t("Si c'est toi, connecte-toi pour suivre la transaction.", "If that was you, log in to follow the deal.") : t("Demande un nouveau lien au vendeur.", "Ask the seller for a new link.")}
        </Empty>
      ) : (
        <main id="contenu" className="grid gap-4">
          {d.photoIds.length > 0 && (
            <div className="flex snap-x gap-2 overflow-x-auto rounded-[1.5rem]">
              {d.photoIds.map((id, i) => <Photo key={id} id={id} token={token} alt={`${d.product}, photo ${i + 1}`} className={`aspect-[4/3] shrink-0 snap-center rounded-[1.5rem] ${d.photoIds.length > 1 ? "w-[88%]" : "w-full"}`} />)}
            </div>
          )}
          <div>
            <h1 className="text-3xl">{d.product}</h1>
            <p className="amount mt-1 text-3xl text-primary-strong">{formatXaf(d.priceXaf, lang)}</p>
            <p className="mt-3 whitespace-pre-line">{d.description}</p>
          </div>
          <Card>
            <h2 className="text-xl">{t("Le vendeur", "The seller")}</h2>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-bold">{d.seller.name}</p><ScoreBadge score={d.seller.score} t={t} /></div>
            <p className="mt-1 text-soft">{d.seller.identityVerified ? t("Identité contrôlée par l'équipe", "Identity reviewed by the team") : t("Identité non contrôlée", "Identity not reviewed")}. {t("Ventes et achats terminés :", "Completed deals:")} {d.seller.deals}. {t("Inscrit depuis le", "Member since")} {formatDate(d.seller.since, lang)}.</p>
          </Card>
          <Card>
            <h2 className="text-xl">{t("Ce que tu paies", "What you pay")}</h2>
            <Breakdown a={d} lang={lang} t={t} view="BUYER" />
          </Card>
          <Card>
            <h2 className="text-xl">{t("Livraison et conditions", "Delivery and terms")}</h2>
            <Rows items={[[t("Catégorie", "Category"), pick(CATEGORY[d.category], lang)], [t("Trajet", "Route"), `${d.sellerCity} ${t("vers", "to")} ${d.deliveryCity}`], [t("Livraison", "Delivery"), pick(DELIVERY[d.deliveryMethod], lang)], [t("Lien valable jusqu'au", "Link valid until"), formatDateTime(d.expiresAt, lang)]]} />
            <p className="mt-3 font-semibold">{t("Conditions de réception", "Conditions on delivery")}</p>
            <p className="whitespace-pre-line text-soft">{d.receiptConditions}</p>
          </Card>
          <MoneyTrack status="AWAITING_BUYER" t={t} amount={formatXaf(d.totalPaidXaf, lang)} />
          {inv.role === "SELLER" ? (
            <Notice title={t("C'est ta transaction", "This is your deal")}>{t("Voici ce que voit ton acheteur.", "This is what your buyer sees.")} <a className="font-bold underline" href={`/transactions/${inv.transactionId}`}>{t("Retour aux détails", "Back to details")}</a></Notice>
          ) : user ? (
            user.emailVerifiedAt ? <AcceptInvitation token={token} /> : <Notice tone="amber" title={t("Confirme d'abord ton email", "Confirm your email first")}><a className="font-bold underline" href="/profil">{t("Ouvrir mon profil", "Open my profile")}</a></Notice>
          ) : (
            <div className="grid gap-3">
              <ButtonLink href={`/inscription?next=/t/${token}`}>{t("Créer un compte pour acheter", "Create an account to buy")}</ButtonLink>
              <ButtonLink variant="ghost" href={`/connexion?next=/t/${token}`}>{t("J'ai déjà un compte", "I already have an account")}</ButtonLink>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
