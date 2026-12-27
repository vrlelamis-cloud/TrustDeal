import { SplashRedirect } from "@/components/splash-redirect";
import { Rosette, TrustShield } from "@/components/trust-shield";
import { currentUser, i18n } from "@/server/page";

export default async function Splash() {
  const user = await currentUser();
  const { t } = await i18n();
  const to = user ? "/accueil" : "/bienvenue";
  return (
    <main className="hero grid min-h-dvh place-content-center justify-items-center px-6 text-center">
      <Rosette className="top-1/2 left-1/2 -mt-72 -ml-72 size-144" />
      <TrustShield intro size={208} />
      <h1 className="enter text-5xl [animation-delay:0.45s] font-extrabold">TrustDeal</h1>
      <p className="enter mt-3 text-xl text-[#c9d8f3] [animation-delay:0.6s]">{t("Achète en confiance, vends en toute sécurité.", "Buy with confidence, sell safely.")}</p>
      <SplashRedirect to={to} />
      <noscript><a href={to} className="mt-6 underline">{t("Continuer", "Continue")}</a></noscript>
    </main>
  );
}
