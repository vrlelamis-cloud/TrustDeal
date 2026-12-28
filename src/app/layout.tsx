import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { LangProvider } from "@/components/i18n-provider";
import { AppStatus } from "@/components/app-status";
import { THEME_COOKIE } from "@/lib/i18n";
import { env, isDemoMode, isDirectMode } from "@/lib/env";
import { getLang } from "@/server/page";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(env().APP_URL),
    title: { default: "TrustDeal", template: "%s | TrustDeal" },
    description: "Pour acheter et vendre entre particuliers au Cameroun. L'acheteur vérifie, puis le vendeur est payé.",
    robots: isDemoMode() ? { index: false, follow: false } : undefined, // une démo ne doit pas passer pour le vrai service
    openGraph: { siteName: "TrustDeal", title: "TrustDeal", description: "L'acheteur vérifie. Le vendeur est payé.", locale: "fr_FR", type: "website" }, // image : opengraph-image.tsx
    icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  };
}
// Fabriquées par scripts/build-fonts.py (Archivo et IBM Plex Sans, licence OFL), hébergées avec le site
const titre = localFont({ src: "../fonts/titre.woff2", weight: "700 800", declarations: [{ prop: "font-stretch", value: "100% 112%" }], variable: "--font-titre", display: "swap" });
const texte = localFont({ src: "../fonts/texte.woff2", weight: "400 700", variable: "--font-texte", display: "swap" });
const LIGHT = "#eef2ef", DARK = "#070e20"; // jeton --page
const savedTheme = async () => { const c = (await cookies()).get(THEME_COOKIE)?.value; return c === "dark" || c === "light" ? c : ""; };
/** Barre du navigateur assortie au thème choisi, ou à celui du téléphone. */
export async function generateViewport(): Promise<Viewport> {
  const saved = await savedTheme();
  return { width: "device-width", initialScale: 1, themeColor: saved ? (saved === "dark" ? DARK : LIGHT) : [{ media: "(prefers-color-scheme: light)", color: LIGHT }, { media: "(prefers-color-scheme: dark)", color: DARK }] };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${titre.variable} ${texte.variable} ${await savedTheme()} ${(await cookies()).has("td_calm") ? "calm" : ""}`}>
      <body>
        <LangProvider lang={lang} direct={isDirectMode()}>
          <a href="#contenu" className="skip">{lang === "en" ? "Skip to content" : "Aller au contenu"}</a>
          {isDemoMode() && <DemoBanner />}
          {children}
          <AppStatus />
        </LangProvider>
      </body>
    </html>
  );
}
