import Link from "next/link";
import { redirect } from "next/navigation";
import { Exchange } from "@/components/exchange";
import { Hero } from "@/components/hero";
import { Logo } from "@/components/logo";
import { FeeLedger, PriceProvider, SharedPrice, StartDeal } from "@/components/price";
import { LangSwitch, ThemeToggle } from "@/components/prefs";
import { Seal } from "@/components/seal";
import { SplashRedirect } from "@/components/splash-redirect";
import { TwoPhones } from "@/components/two-phones";
import { Questions } from "@/components/ui";
import { isDemoMode, isDirectMode } from "@/lib/env";
import { sealArt } from "@/lib/seal";
import { currentUser, i18n } from "@/server/page";
import { questions } from "@/server/questions";
import { getSettings } from "@/server/settings";

export default async function Home() {
  const user = await currentUser();
  if (user) redirect("/accueil");
  const { t, lang } = await i18n();
  const [settings, qa] = await Promise.all([getSettings(), questions(t, lang)]);
  const rate = (settings.commissionBps / 100).toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  const direct = isDirectMode();
  const sides = direct ? [
    { who: t("Tu achètes", "You buy"), tone: "text-buyer-ink", lines: [t("Tu vois le produit, le prix et les conditions avant de dire oui.", "You see the item, price and terms before saying yes."), t("Tu vérifies le produit, puis tu paies le vendeur.", "You check the item, then pay the seller."), t("S'il n'est pas conforme, tu le refuses et tu gardes ton argent.", "If it is not as described, you refuse it and keep your money.")] },
    { who: t("Tu vends", "You sell"), tone: "text-safe-ink", lines: [t("Tu crées la vente et tu envoies le lien sur WhatsApp.", "You create the deal and send the link on WhatsApp."), t("L'acheteur a accepté le prix par écrit avant que tu te déplaces.", "The buyer accepted the price in writing before you travel."), t("Chaque vente terminée avec une nouvelle personne fait monter ton TrustScore.", "Every completed deal with a new person raises your TrustScore.")] },
  ] : [
    { who: t("Tu achètes", "You buy"), tone: "text-buyer-ink", lines: [t("Tu vois le produit, le prix et les conditions avant de payer.", "You see the item, price and terms before paying."), t("Tu vérifies le produit avant de confirmer.", "You check the item before confirming."), t("S'il y a un problème, tu ouvres un litige et l'argent reste bloqué.", "If something is wrong, you open a dispute and the money stays on hold.")] },
    { who: t("Tu vends", "You sell"), tone: "text-safe-ink", lines: [t("Tu crées la vente et tu envoies le lien sur WhatsApp.", "You create the deal and send the link on WhatsApp."), t("Tu expédies seulement quand le paiement est confirmé.", "You ship only once the payment is confirmed."), t("Tu es payé dès que l'acheteur confirme.", "You are paid as soon as the buyer confirms.")] },
  ];
  return (
    <PriceProvider commissionBps={settings.commissionBps} defaultFeePayer={settings.defaultFeePayer}>
      <SplashRedirect />
      <header className="@container absolute inset-x-0 z-10 mx-auto flex h-16 max-w-[96rem] items-center justify-between px-5 short:h-14 lg:h-20 lg:px-8">
        <Logo />
        <div className="flex items-center gap-1 sm:gap-3"><LangSwitch /><ThemeToggle /><Link href="/connexion" className="inline-flex min-h-12 items-center px-3 font-semibold underline-offset-4 hover:underline max-sm:hidden">{t("Se connecter", "Log in")}</Link></div>
      </header>
      <main id="contenu">
        <Hero />
        <Exchange />
        {direct ? <section className="mx-auto max-w-6xl px-5 py-16 lg:grid lg:grid-cols-[1fr_1.35fr] lg:gap-20 lg:px-8 lg:py-28">
          <div><h2 className="text-title">{t("Gratuit au lancement, et clair sur ses limites", "Free at launch, and clear about its limits")}</h2><p className="mt-4 max-w-[32rem] text-lg text-soft">{t("Aucune commission et aucun abonnement aujourd'hui. Si cela change, tu le sauras avant.", "No fee and no subscription today. If that changes, you will know first.")}</p></div>
          <dl className="mt-7 divide-y divide-line border-y-2 border-ink text-lg lg:mt-0">{[
            [t("TrustDeal écrit l'accord", "TrustDeal writes the deal down"), t("Produit, prix, conditions et dates : les deux personnes voient la même chose.", "Item, price, terms and dates: both people see the same thing.")],
            [t("TrustDeal garde l'historique", "TrustDeal keeps the history"), t("Avis, ventes terminées et problèmes signalés restent liés au compte.", "Reviews, completed deals and reported problems stay with the account.")],
            [t("TrustDeal ne garde pas l'argent", "TrustDeal does not hold the money"), t("Tu paies la personne directement. L'équipe ne peut donc pas te rembourser.", "You pay the person directly. So the team cannot refund you.")],
          ].map(([a, b]) => <div key={a} className="py-4"><dt className="font-bold">{a}</dt><dd className="mt-1 text-soft">{b}</dd></div>)}</dl>
        </section> : <section className="mx-auto max-w-6xl px-5 py-16 lg:grid lg:grid-cols-[1fr_1.35fr] lg:gap-20 lg:px-8 lg:py-28">
          <div>
            <h2 className="text-title">{t("Tu connais le prix exact avant de dire oui", "You know the exact price before saying yes")}</h2>
            <p className="mt-4 max-w-[32rem] text-lg text-soft">{t(`Une seule commission, ${rate} % du prix du produit. Le vendeur choisit qui la paie.`, `One single fee, ${rate}% of the item price. The seller chooses who pays it.`)}</p>
          </div>
          <div className="mt-7 lg:mt-0"><FeeLedger /></div>
        </section>}
        <TwoPhones />
        <section className="pt-16 lg:pt-28">
          <h2 className="mx-auto max-w-6xl px-5 text-title lg:px-8"><span className="block max-w-[40rem]">{t("Chacun sait quoi faire, et quand", "Everyone knows what to do, and when")}</span></h2>
          {/* La même coupe que le sceau : l'acheteur d'un côté, le vendeur de l'autre */}
          <div className="relative isolate mt-8 overflow-hidden lg:mt-12">
            <svg viewBox="0 0 1000 1000" className="seal absolute top-0 left-1/2 -z-10 h-full -translate-x-1/2 max-md:hidden" aria-hidden><path className="ground-right" d="M-4000-4000H5000V5000H-4000z" /><path className="ground-left" d={sealArt("TrustDeal").ground} /></svg>
            <div className="mx-auto grid max-w-6xl md:grid-cols-2 md:gap-x-40 md:px-8">
              {sides.map((s, k) => (
                <div key={s.who} className={`px-5 py-9 md:bg-transparent md:px-0 md:py-14 lg:py-20 ${k ? "bg-seller-ground" : "bg-buyer-ground"}`}>
                  <h3 className={`text-3xl ${s.tone}`}>{s.who}</h3>
                  <ul className="mt-2 divide-y divide-ink/15 text-lg">{s.lines.map((l) => <li key={l} className="py-3.5">{l}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-16 lg:grid lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:px-8 lg:py-28">
          <h2 className="text-title">{t("Questions fréquentes", "Common questions")}</h2>
          <div className="mt-6 text-lg lg:mt-0"><Questions items={qa} /></div>
        </section>
        <section className="lamp overflow-hidden bg-page text-ink">
          <div className="mx-auto grid max-w-6xl items-center gap-x-16 px-5 pt-16 pb-14 lg:grid-cols-[1.3fr_1fr] lg:px-8 lg:py-24">
            <div>
              <h2 className="max-w-[34rem] text-title">{isDemoMode() ? t("Essaie une vente complète, sans argent réel", "Try a full deal, with no real money") : t("Ta vente est déjà commencée", "Your deal has already started")}</h2>
              <p className="mt-4 max-w-[34rem] text-lg text-soft">{isDemoMode() ? t("Cette version est une démonstration : paiements, emails et SMS sont simulés. Ne l'utilise pas pour une vraie vente.", "This version is a demonstration: payments, emails and SMS are simulated. Do not use it for a real deal.") : t("Il te faut un nom, une photo et un prix.", "You need a name, a photo and a price.")} {t("Ton prix est gardé :", "Your price is kept:")} <SharedPrice value="title" />.</p>
              <StartDeal className="mt-7 min-h-14 w-full px-9 text-lg sm:w-auto" />
            </div>
            <Seal seed="TrustDeal" tone="done" place="seller" className="mx-auto mt-14 w-64 lg:mt-0 lg:w-full lg:max-w-96" />
          </div>
        </section>
      </main>
      <footer className="lamp bg-page text-ink"><div className="mx-auto flex max-w-6xl flex-wrap gap-x-7 border-t border-line px-3 py-5 lg:px-6">
        {[["/aide", t("Aide", "Help")], ["/conditions", t("Conditions d'utilisation", "Terms of use")], ["/confidentialite", t("Confidentialité", "Privacy")]].map(([h, l]) => <Link key={h} href={h} className="inline-flex min-h-12 min-w-12 items-center px-2 text-soft underline-offset-4 hover:underline">{l}</Link>)}
      </div></footer>
    </PriceProvider>
  );
}
