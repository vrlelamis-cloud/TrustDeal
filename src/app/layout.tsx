import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { LangProvider } from "@/components/i18n-provider";
import { RegisterSw } from "@/components/register-sw";
import { THEME_COOKIE } from "@/lib/i18n";
import { env, isDemoMode } from "@/lib/env";
import { getLang } from "@/server/page";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(env().APP_URL),
    title: { default: "TrustDeal", template: "%s | TrustDeal" },
    description: "Achète en confiance, vends en toute sécurité.",
    icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  };
}
export const viewport: Viewport = { themeColor: "#102A56", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = await getLang();
  const dark = (await cookies()).get(THEME_COOKIE)?.value === "dark";
  return (
    <html lang={lang} className={dark ? "dark" : ""}>
      <body>
        <LangProvider lang={lang}>
          {isDemoMode() && <DemoBanner />}
          {children}
          <RegisterSw />
        </LangProvider>
      </body>
    </html>
  );
}
