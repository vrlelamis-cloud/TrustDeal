import Link from "next/link";
import { after } from "next/server";
import { ChevronRight, LinkIcon, Plus, ScrollText } from "lucide-react";
import { DealItem, Photo } from "@/components/deal";
import { ThemeToggle } from "@/components/prefs";
import { Count, Rolling, Rosette } from "@/components/trust-shield";
import { ButtonLink, Card, Empty, Notice } from "@/components/ui";
import { formatXaf } from "@/lib/format";
import { i18n, requireUser } from "@/server/page";
import { maintenanceIfDue } from "@/server/services/misc";
import { dashboard } from "@/server/services/transactions";

export const metadata = { title: "Accueil" };
export default async function Page() {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const d = await dashboard(user);
  after(maintenanceIfDue);
  const stats = [
    { n: d.all, label: t("Mes transactions", "My deals"), href: "/transactions" },
    { n: d.open, label: t("En cours", "In progress"), href: "/transactions?filtre=open" },
    { n: d.completed, label: t("Terminées", "Completed"), href: "/historique" },
    { n: d.disputes, label: t("Litiges ouverts", "Open disputes"), href: "/litiges", alert: d.disputes > 0 },
  ];
  const act = (x: (typeof d.todo)[number]) => ({ AWAITING_BUYER: [t("Envoie le lien à ton acheteur", "Send the link to your buyer"), ""], AWAITING_PAYMENT: [t("Paie pour lancer l'expédition", "Pay so the seller can ship"), "/payer"], SHIPMENT_AUTHORIZED: [t("Expédie, le paiement est confirmé", "Ship it, the payment is confirmed"), "/livraison"], SHIPPED: [t("Vérifie le produit à l'arrivée", "Check the item on arrival"), "/reception"] } as Partial<Record<typeof x.status, [string, string]>>)[x.status] ?? [t("Voir les détails", "View details"), ""];
  return (
    <div className="grid grid-cols-1 gap-5">
      {!user.emailVerifiedAt && <Notice tone="amber" title={t("Confirme ton email pour acheter et vendre", "Confirm your email to buy and sell")}><Link href="/profil" className="font-semibold underline">{t("Ouvrir mon profil", "Open my profile")}</Link></Notice>}
      <section className="hero -order-1 rounded-[1.75rem] p-5 shadow-lift sm:p-7">
        <Rosette className="-top-32 -right-28 size-96" />
        <div className="flex items-center justify-between gap-3"><h1 className="text-2xl">{t("Bonjour", "Hello")} {user.firstName}</h1><ThemeToggle className="-mr-2 bg-white/10 text-white md:hidden" /></div>
        <p className="mt-5 text-mist">{t("Gardé par le partenaire en ce moment", "Held by the partner right now")}</p>
        <p className="amount mt-1"><Rolling text={formatXaf(d.heldXaf, lang)} max={2.75} /></p>
        <ButtonLink href="/transactions/nouvelle" variant="light" className="mt-6 min-h-14 w-full text-lg"><Plus className="size-6" aria-hidden />{t("Nouvelle transaction", "New deal")}</ButtonLink>
      </section>
      {d.todo.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl">{t("À toi de jouer", "Your move")}</h2>
          <ul className="panel divide-y divide-line px-4">
            {d.todo.map((x) => { const [label, to] = act(x); return (
              <li key={x.id}><Link href={`/transactions/${x.id}${to}`} className="group flex min-h-18 items-center gap-3.5 py-3">
                <Photo id={x.photoId} className="size-12 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1"><span className="block leading-snug font-bold">{label}</span><span className="block truncate text-soft"><b className="amount text-ink">{formatXaf(x.priceXaf, lang)}</b> {x.product}</span></span>
                <ChevronRight className="size-5 shrink-0 text-primary-strong transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
              </Link></li>); })}
          </ul>
        </section>
      )}
      <div>
        <div className="grid grid-cols-2 gap-3">
          <ButtonLink href="/rejoindre" variant="secondary" className="px-3"><LinkIcon className="size-5 shrink-0" aria-hidden />{t("Rejoindre", "Join")}</ButtonLink>
          <ButtonLink href="/historique" variant="secondary" className="px-3"><ScrollText className="size-5 shrink-0" aria-hidden />{t("Historique", "History")}</ButtonLink>
        </div>
      </div>
      <ul className="panel grid grid-cols-2 overflow-hidden sm:grid-cols-4">
        {stats.map((s, i) => (
          <li key={s.href} className={`border-line ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
            <Link href={s.href} className="flex h-full flex-col p-4 transition-colors hover:bg-sunken active:bg-sunken"><span className={`amount text-3xl ${s.alert ? "text-alert-ink" : ""}`}><Count n={s.n} /></span><span className="text-soft">{s.label}</span></Link>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="mb-3 text-xl">{t("Transactions récentes", "Recent deals")}</h2>
        {d.recent.length ? <Card><ul className="divide-y divide-line">{d.recent.map((x) => <DealItem key={x.id} d={x} lang={lang} t={t} />)}</ul></Card>
          : <Empty title={t("Ta première transaction t'attend", "Your first deal awaits")}>{t("Tu vends quelque chose ? Crée une transaction et envoie le lien. Tu achètes ? Ouvre le lien du vendeur.", "Selling something? Create a deal and send the link. Buying? Open the seller's link.")}</Empty>}
      </section>
    </div>
  );
}
