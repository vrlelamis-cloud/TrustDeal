import Link from "next/link";
import { redirect } from "next/navigation";
import { Exchange } from "@/components/exchange";
import { FeeCalculator } from "@/components/fee-calculator";
import { Logo } from "@/components/logo";
import { LangSwitch, ThemeToggle } from "@/components/prefs";
import { SplashRedirect } from "@/components/splash-redirect";
import { Tilt } from "@/components/tilt";
import { Rosette, TrustShield } from "@/components/trust-shield";
import { ButtonLink, Questions } from "@/components/ui";
import { isDemoMode } from "@/lib/env";
import { currentUser, i18n } from "@/server/page";
import { questions } from "@/server/questions";
import { getSettings } from "@/server/settings";

const LINK = "inline-flex min-h-12 items-center rounded-lg font-semibold text-primary-strong underline underline-offset-4";
export default async function Home() {
  const user = await currentUser();
  if (user) redirect("/accueil");
  const { t, lang } = await i18n();
  const [settings, qa] = await Promise.all([getSettings(), questions(t, lang)]);
  const create = t("Créer mon compte", "Create my account");
  const sides = [
    { who: t("Tu vends", "You sell"), tone: "text-safe-ink", lines: [t("Tu crées la vente et tu envoies le lien sur WhatsApp.", "You create the deal and send the link on WhatsApp."), t("Tu expédies seulement quand le paiement est confirmé.", "You ship only once the payment is confirmed."), t("Tu es payé dès que l'acheteur confirme.", "You are paid as soon as the buyer confirms.")] },
    { who: t("Tu achètes", "You buy"), tone: "text-primary-strong", lines: [t("Tu vois le produit, le prix et les conditions avant de payer.", "You see the item, price and terms before paying."), t("Tu vérifies le produit avant de confirmer.", "You check the item before confirming."), t("S'il y a un problème, tu ouvres un litige et l'argent reste bloqué.", "If something is wrong, you open a dispute and the money stays on hold.")] },
  ];
  return (
    <>
      <SplashRedirect />
      <div className="relative">
        <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-4 lg:px-8">
          <Logo />
          <div className="flex items-center gap-1 sm:gap-3"><LangSwitch /><ThemeToggle /><Link href="/connexion" className={`${LINK} max-sm:hidden`}>{t("Se connecter", "Log in")}</Link></div>
        </header>
      <main id="contenu">
        <div className="scene pt-20" style={{ "--glow-3": "transparent" } as React.CSSProperties}>
        <section className="mx-auto grid max-w-6xl items-center gap-x-10 px-5 pb-12 lg:min-h-[34rem] lg:grid-cols-[1.15fr_1fr] lg:px-8 lg:pb-20">
          <div className="pt-4 lg:pt-0">
            <h1 className="text-display">{t("Le vendeur est payé quand tu as vérifié le produit.", "The seller is paid once you have checked the item.")}</h1>
            <p className="mt-4 max-w-[34rem] text-lg text-soft lg:text-xl">{t("Pour acheter et vendre entre particuliers au Cameroun. L'argent attend chez un partenaire de paiement jusqu'à la réception.", "For people buying and selling in Cameroon. The money waits with a payment partner until delivery.")}</p>
            <div className="mt-6 flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
              <ButtonLink href="/inscription" className="min-h-14 px-7 text-lg">{create}</ButtonLink>
              <Link href="/connexion" className={`${LINK} justify-center sm:hidden`}>{t("J'ai déjà un compte", "I already have an account")}</Link>
              <a href="#echange" className={`${LINK} max-sm:hidden`}>{t("Voir comment ça marche", "See how it works")}</a>
            </div>
          </div>
          <div className="relative isolate grid place-items-center py-4 lg:py-0">
            <Rosette className="top-1/2 left-1/2 -mt-60 -ml-60 size-120 lg:-mt-72 lg:-ml-72 lg:size-144" />
            <Tilt><TrustShield intro orbit size={300} className="h-auto w-52 lg:w-88" /></Tilt>
          </div>
        </section>
        </div>
        <Exchange />
        <section className="mx-auto max-w-6xl px-5 py-16 lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16 lg:px-8 lg:py-28">
          <div>
            <h2 className="text-title">{t("Tu connais le prix exact avant de dire oui", "You know the exact price before saying yes")}</h2>
            <p className="mt-3 max-w-[32rem] text-lg text-soft">{t("Une seule commission, sur le prix du produit. Le vendeur choisit qui la paie. Essaie avec ton prix.", "One single fee, on the item price. The seller chooses who pays it. Try it with your price.")}</p>
          </div>
          <div className="mt-7 lg:mt-0"><FeeCalculator commissionBps={settings.commissionBps} defaultFeePayer={settings.defaultFeePayer} /></div>
        </section>
        <section className="bg-sunken/70">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-24">
            <h2 className="max-w-[40rem] text-title">{t("Chacun sait quoi faire, et quand", "Everyone knows what to do, and when")}</h2>
            <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-0 md:divide-x md:divide-field/40">
              {sides.map((s, k) => (
                <div key={s.who} className={k ? "md:pl-10 lg:pl-16" : "md:pr-10 lg:pr-16"}>
                  <h3 className={`text-2xl ${s.tone}`}>{s.who}</h3>
                  <ul className="mt-3 grid gap-3 text-lg">{s.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-16 lg:grid lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:px-8 lg:py-28">
          <h2 className="text-title">{t("Questions fréquentes", "Common questions")}</h2>
          <div className="mt-6 text-lg lg:mt-0"><Questions items={qa} /></div>
        </section>
        <section className="band">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-24">
            <h2 className="max-w-[38rem] text-title">{isDemoMode() ? t("Essaie une vente complète, sans argent réel", "Try a full deal, with no real money") : t("Prépare ta première vente", "Set up your first deal")}</h2>
            <p className="mt-3 max-w-[34rem] text-lg text-mist">{isDemoMode() ? t("Cette version est une démonstration : paiements, emails et SMS sont simulés. Ne l'utilise pas pour une vraie vente.", "This version is a demonstration: payments, emails and SMS are simulated. Do not use it for a real deal.") : t("Il te faut un nom, une photo et un prix.", "You need a name, a photo and a price.")}</p>
            <ButtonLink href="/inscription" variant="light" className="mt-7 min-h-14 w-full px-7 text-lg sm:w-auto">{create}</ButtonLink>
          </div>
        </section>
      </main>
      </div>
      <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-7 px-5 py-6 lg:px-8">
        {[["/aide", t("Aide", "Help")], ["/conditions", t("Conditions d'utilisation", "Terms of use")], ["/confidentialite", t("Confidentialité", "Privacy")]].map(([h, l]) => <Link key={h} href={h} className="inline-flex min-h-12 min-w-12 items-center px-2 text-soft underline-offset-4 hover:underline">{l}</Link>)}
      </footer>
    </>
  );
}
