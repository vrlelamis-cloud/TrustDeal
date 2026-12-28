import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/logo";
import { PasswordGate } from "@/components/password-gate";
import { ThemeToggle } from "@/components/prefs";
import { ButtonLink } from "@/components/ui";
import { i18n, requireAdmin } from "@/server/page";
export const metadata = { title: "Administration" };
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const { t } = await i18n();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-4"><Logo /><div className="flex items-center gap-2"><ThemeToggle /><ButtonLink href="/accueil" variant="ghost"><span>{t("Quitter", "Leave")}<span className="max-sm:sr-only"> {t("l'administration", "administration")}</span></span></ButtonLink></div></header>
      <AdminNav permissions={admin.permissions} />
      <main id="contenu" className="mt-6">{children}</main>
      <PasswordGate />
    </div>
  );
}
