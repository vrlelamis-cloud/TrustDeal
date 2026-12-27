import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui";
import { i18n, requireAdmin } from "@/server/page";
export const metadata = { title: "Administration" };
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const { t } = await i18n();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12">
      <header className="flex items-center justify-between py-4"><Logo /><ButtonLink href="/accueil" variant="ghost">{t("Quitter l'administration", "Leave administration")}</ButtonLink></header>
      <AdminNav permissions={admin.permissions} />
      <main className="mt-6">{children}</main>
    </div>
  );
}
