"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { AdminPermission } from "@/generated/prisma/enums";
import { useI18n } from "./i18n-provider";
export function AdminNav({ permissions }: { permissions: AdminPermission[] }) {
  const { t } = useI18n();
  const path = usePathname();
  const items: [string, string, AdminPermission][] = [
    ["/admin", t("Tableau de bord", "Dashboard"), "TRANSACTIONS_READ"], ["/admin/utilisateurs", t("Utilisateurs", "Users"), "USERS_READ"], ["/admin/transactions", "Transactions", "TRANSACTIONS_READ"],
    ["/admin/paiements", t("Paiements", "Payments"), "PAYMENTS_READ"], ["/admin/litiges", t("Litiges", "Disputes"), "DISPUTES_MANAGE"], ["/admin/signalements", t("Signalements", "Reports"), "REPORTS_MANAGE"],
    ["/admin/identites", t("Identités", "Identities"), "IDENTITY_REVIEW"], ["/admin/parametres", t("Paramètres", "Settings"), "SETTINGS_MANAGE"], ["/admin/journaux", t("Journaux", "Logs"), "AUDIT_READ"],
  ];
  // Téléphone : la rangée défile, l'onglet ouvert doit rester visible
  const nav = useRef<HTMLElement>(null);
  const show = (el?: HTMLElement | null) => { const n = nav.current; if (n && el) n.scrollLeft = el.offsetLeft - n.offsetLeft - (n.clientWidth - el.offsetWidth) / 2; };
  useEffect(() => show(nav.current?.querySelector<HTMLElement>("[aria-current]")), [path]);
  const on = (h: string) => (h === "/admin" ? path === h : path.startsWith(h));
  return <nav ref={nav} onFocus={(e) => show(e.target)} aria-label={t("Administration", "Administration")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:flex-wrap">{items.filter(([, , p]) => permissions.includes(p)).map(([h, l]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 font-semibold transition-colors ${on(h) ? "bg-ink text-page" : "border border-line bg-surface"}`}>{l}</Link>)}</nav>;
}
