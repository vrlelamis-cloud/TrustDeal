"use client";
import { ArrowLeftRight, Bell, Home, Plus, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "./i18n-provider";
import { Logo } from "./logo";

export function Nav({ unread, admin }: { unread: number; admin: boolean }) {
  const { t } = useI18n();
  const path = usePathname();
  const items = [
    { href: "/accueil", label: t("Accueil", "Home"), Icon: Home },
    { href: "/transactions", label: t("Transactions", "Deals"), Icon: ArrowLeftRight },
    { href: "/transactions/nouvelle", label: t("Créer", "Create"), Icon: Plus, main: true },
    { href: "/notifications", label: t("Notifications", "Alerts"), Icon: Bell, badge: unread },
    { href: "/profil", label: t("Profil", "Profile"), Icon: User },
  ];
  const active = (h: string) => (h === "/transactions" ? path.startsWith(h) && path !== "/transactions/nouvelle" : path.startsWith(h));
  return (
    <>
      <nav aria-label={t("Navigation principale", "Main navigation")} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:h-dvh md:border-0 md:bg-transparent md:pt-8">
        <div className="mb-8 hidden md:block"><Logo /></div>
        <ul className="grid grid-cols-5 md:grid-cols-1 md:gap-1">
          {items.map(({ href, label, Icon, main, badge }) => (
            <li key={href}>
              <Link href={href} aria-current={active(href) ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.8rem] font-semibold md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base ${active(href) ? "text-primary-strong md:bg-primary-soft" : "text-soft"}`}>
                <span className={`relative grid place-items-center ${main ? "size-9 rounded-xl bg-primary text-white md:size-6 md:rounded-md" : "h-9 w-6 md:size-6"}`}>
                  <Icon className={main ? "size-6 md:size-4" : "size-6"} strokeWidth={active(href) || main ? 2.5 : 2} aria-hidden />
                  {!!badge && <span className="absolute -top-1.5 -right-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-alert px-1 text-xs text-white">{badge > 9 ? "9+" : badge}</span>}
                </span>
                {label}
                {!!badge && <span className="sr-only">({badge} {t("non lues", "unread")})</span>}
              </Link>
            </li>
          ))}
          {admin && <li className="hidden md:block"><Link href="/admin" className="mt-4 flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold text-soft"><ShieldCheck className="size-6" />{t("Administration", "Administration")}</Link></li>}
        </ul>
      </nav>
    </>
  );
}
