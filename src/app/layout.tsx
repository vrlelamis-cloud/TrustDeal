import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { LangProvider } from "@/components/i18n-provider";
import { AppStatus } from "@/components/app-status";
import { THEME_COOKIE } from "@/lib/i18n";
import { env, isDemoMode } from "@/lib/env";
import { getLang } from "@/server/page";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(env().APP_URL),
    title: { default: "TrustDeal", template: "%s | TrustDeal" },
    description: "Achète en confiance, vends en toute sécurité.",
    robots: isDemoMode() ? { index: false, follow: false } : undefined, // une démo ne doit pas passer pour le vrai service
    openGraph: { siteName: "TrustDeal", title: "TrustDeal", description: "Achète en confiance, vends en toute sécurité.", images: ["/icon-512.png"], locale: "fr_FR", type: "website" },
    icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  };
}
const plex = localFont({ src: "../../node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2", weight: "100 700", variable: "--font-plex", display: "swap" });
const LIGHT = "#f8fafc", DARK = "#050a18";
const savedTheme = async () => { const c = (await cookies()).get(THEME_COOKIE)?.value; return c === "dark" || c === "light" ? c : ""; };
/** Barre du navigateur assortie au thème choisi, ou à celui du téléphone. */
export async function generateViewport(): Promise<Viewport> {
  const saved = await savedTheme();
  return { width: "device-width", initialScale: 1, themeColor: saved ? (saved === "dark" ? DARK : LIGHT) : [{ media: "(prefers-color-scheme: light)", color: LIGHT }, { media: "(prefers-color-scheme: dark)", color: DARK }] };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${plex.variable} ${await savedTheme()} ${(await cookies()).has("td_calm") ? "calm" : ""}`}>
      <body>
        <LangProvider lang={lang}>
          <a href="#contenu" className="skip">{lang === "en" ? "Skip to content" : "Aller au contenu"}</a>
          {isDemoMode() && <DemoBanner />}
          {children}
          <AppStatus />
        </LangProvider>
      </body>
    </html>
  );
}
