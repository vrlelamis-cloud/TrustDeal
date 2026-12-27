"use client";
import { ArrowLeftRight, Bell, Home, Plus, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "./i18n-provider";
import { Logo } from "./logo";
import { ThemeToggle } from "./prefs";

export function Nav({ unread, admin }: { unread: number; admin: boolean }) {
  const { t } = useI18n();
  const path = usePathname();
  const items = [
    { href: "/accueil", label: t("Accueil", "Home"), Icon: Home },
    { href: "/transactions", label: t("Transactions", "Deals"), short: t("Ventes", "Deals"), Icon: ArrowLeftRight },
    { href: "/transactions/nouvelle", label: t("Créer", "Create"), Icon: Plus, main: true },
    { href: "/notifications", label: t("Alertes", "Alerts"), Icon: Bell, badge: unread },
    { href: "/profil", label: t("Profil", "Profile"), Icon: User },
  ];
  const active = (h: string) => (h === "/transactions" ? path.startsWith(h) && path !== "/transactions/nouvelle" : path.startsWith(h));
  const at = items.findIndex((i) => active(i.href) && !i.main);
  return (
    <nav aria-label={t("Navigation principale", "Main navigation")} className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:sticky md:top-0 md:h-dvh md:px-0 md:pt-8">
      <div className="mb-8 hidden items-center justify-between md:flex"><Logo /><ThemeToggle /></div>
      <div className="@container mx-auto max-w-md [@media(max-height:480px)]:max-w-xl md:max-w-none">
      <ul className="relative grid grid-cols-5 glass rounded-[1.6rem] p-1.5 shadow-dock md:grid-cols-1 md:gap-1 md:rounded-none md:[background:none] md:[backdrop-filter:none] md:p-0 md:shadow-none">
        <li aria-hidden className={`pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/5)] rounded-[1.2rem] bg-primary-soft transition duration-400 ease-settle md:hidden ${at < 0 ? "opacity-0" : ""}`} style={{ transform: `translateX(${Math.max(at, 0) * 100}%)` }} />
        {items.map(({ href, label, short, Icon, main, badge }) => (
          <li key={href} className="relative">
            <Link href={href} aria-current={active(href) ? "page" : undefined}
              className={`flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-[1.2rem] text-xs font-semibold transition duration-200 active:scale-95 [@media(max-height:480px)]:min-h-12 [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:gap-1 md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-2xl md:px-3 md:text-base ${active(href) ? "text-primary-strong md:bg-primary-soft" : "text-soft md:hover:bg-sunken"}`}>
              <span className={`relative grid place-items-center ${main ? "size-8 rounded-full bg-primary text-white md:size-6" : "size-8 md:size-6"}`}>
                <Icon className={`${main ? "size-5 md:size-4" : "size-6"} ${badge ? "bell" : ""}`} strokeWidth={active(href) || main ? 2.5 : 2} aria-hidden />
                {!!badge && <span className="pop absolute -top-0.5 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-alert px-1 text-xs text-white">{badge > 9 ? "9+" : badge}</span>}
              </span>
              {short ? <><span className="@max-[21.5rem]:hidden md:inline">{label}</span><span className="@min-[21.5rem]:hidden md:hidden">{short}</span></> : label}
              {!!badge && <span className="sr-only">({badge} {t("non lues", "unread")})</span>}
            </Link>
          </li>
        ))}
        {admin && <li className="hidden md:block"><Link href="/admin" className="mt-4 flex min-h-12 items-center gap-3 rounded-2xl px-3 font-semibold text-soft hover:bg-sunken"><ShieldCheck className="size-6" />{t("Administration", "Administration")}</Link></li>}
      </ul>
      </div>
    </nav>
  );
}
