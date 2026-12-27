import { LogoMark } from "@/components/logo";
import { SplashRedirect } from "@/components/splash-redirect";
import { currentUser, i18n } from "@/server/page";

export default async function Splash() {
  const user = await currentUser();
  const { t } = await i18n();
  const to = user ? "/accueil" : "/bienvenue";
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center bg-[#102a56] px-6 text-center text-white">
      <div className="seal rounded-[2rem] bg-white p-6"><LogoMark size={96} /></div>
      <h1 className="mt-7 text-5xl font-extrabold">TrustDeal</h1>
      <p className="mt-3 text-xl text-[#c9d8f3]">{t("Achète en confiance, vends en toute sécurité.", "Buy with confidence, sell safely.")}</p>
      <SplashRedirect to={to} />
      <noscript><a href={to} className="mt-6 underline">{t("Continuer", "Continue")}</a></noscript>
    </main>
  );
}
