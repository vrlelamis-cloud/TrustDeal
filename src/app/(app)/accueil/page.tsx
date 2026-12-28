import Link from "next/link";
import { after } from "next/server";
import { ChevronRight, LinkIcon, Plus, ScrollText } from "lucide-react";
import { DealItem } from "@/components/deal";
import { Count, Rolling } from "@/components/figures";
import { ThemeToggle } from "@/components/prefs";
import { CoinArt, DealSeal } from "@/components/seal";
import { ButtonLink, Empty, Notice, Section } from "@/components/ui";
import { isDirectMode } from "@/lib/env";
import { formatXaf } from "@/lib/format";
import { i18n, requireUser } from "@/server/page";
import { maintenanceIfDue } from "@/server/services/misc";
import { dashboard } from "@/server/services/transactions";

export const metadata = { title: "Accueil" };
export default async function Page() {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const d = await dashboard(user), direct = isDirectMode();
  after(maintenanceIfDue);
  const stats = [
    { n: d.all, label: t("Mes transactions", "My deals"), href: "/transactions" },
    { n: d.open, label: t("En cours", "In progress"), href: "/transactions?filtre=open" },
    { n: d.completed, label: t("Terminées", "Completed"), href: "/historique" },
    { n: d.disputes, label: direct ? t("Problèmes ouverts", "Open problems") : t("Litiges ouverts", "Open disputes"), href: "/litiges", alert: d.disputes > 0 },
  ];
  const act = (x: (typeof d.todo)[number]) => x.payTiming ? ({ AWAITING_BUYER: [t("Envoie le lien", "Send the link"), ""], AWAITING_PAYMENT: [t("Paie le vendeur", "Pay the seller"), "/payer"], PAYMENT_PROCESSING: [t("As-tu reçu l'argent ?", "Did you get the money?"), ""], SHIPMENT_AUTHORIZED: [t("Livre le produit", "Deliver the item"), ""], SHIPPED: [t("Vérifie le produit", "Check the item"), "/reception"], RECEIVED: [t("As-tu reçu l'argent ?", "Did you get the money?"), ""] } as Partial<Record<typeof x.status, [string, string]>>)[x.status] ?? [t("Voir les détails", "View details"), ""] : ({ AWAITING_BUYER: [t("Envoie le lien", "Send the link"), ""], AWAITING_PAYMENT: [t("Passe au paiement", "Make the payment"), "/payer"], SHIPMENT_AUTHORIZED: [t("Expédie le produit", "Ship the item"), "/livraison"], SHIPPED: [t("Vérifie le produit", "Check the item"), "/reception"] } as Partial<Record<typeof x.status, [string, string]>>)[x.status] ?? [t("Voir les détails", "View details"), ""];
  return (
    <div className="grid grid-cols-1 gap-9">
      <section>
        <div className="flex items-center justify-between gap-3"><h1 className="min-w-0 text-[1.9rem] wrap-break-word">{t("Bonjour", "Hello")} {user.firstName}</h1><ThemeToggle className="-mr-2 md:hidden" /></div>
        {!user.emailVerifiedAt && <div className="mt-3"><Notice tone="amber" title={t("Confirme ton email pour acheter et vendre", "Confirm your email to buy and sell")}><Link href="/profil" className="font-semibold underline">{t("Ouvrir mon profil", "Open my profile")}</Link></Notice></div>}
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <svg viewBox="345 345 310 310" className="size-14 shrink-0" aria-hidden><CoinArt /></svg>
          <div className="min-w-0 flex-1 basis-48"><p className="text-soft">{direct ? t("Tes ventes et achats en cours", "Your open deals") : t("Gardé par le partenaire", "Held by the partner")}</p><p className="amount"><Rolling text={formatXaf(direct ? d.openXaf : d.heldXaf, lang)} max={2.4} /></p></div>
        </div>
        <ButtonLink href="/transactions/nouvelle" className="mt-5 min-h-14 w-full text-lg"><Plus className="size-6" aria-hidden />{t("Nouvelle transaction", "New deal")}</ButtonLink>
        <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
          <ButtonLink href="/rejoindre" variant="ghost" className="px-3"><LinkIcon className="size-5 shrink-0" aria-hidden />{t("Rejoindre", "Join")}</ButtonLink>
          <ButtonLink href="/historique" variant="ghost" className="px-3"><ScrollText className="size-5 shrink-0" aria-hidden />{t("Historique", "History")}</ButtonLink>
        </div>
      </section>
      {d.todo.length > 0 && (
        <Section title={t("À toi de jouer", "Your move")}>
          <ul className="mt-1 divide-y divide-line">
            {d.todo.map((x) => { const [label, to] = act(x); return (
              <li key={x.id} className="@container"><Link href={`/transactions/${x.id}${to}`} className="group flex min-h-20 items-center gap-4 py-3 @max-[16.5rem]:flex-wrap @max-[16.5rem]:justify-between">
                <DealSeal seed={x.reference} status={x.status} timing={x.payTiming} mini className="size-15 shrink-0" />
                <span className="min-w-0 flex-1 @max-[16.5rem]:order-last @max-[16.5rem]:basis-full"><span className="block text-lg leading-snug font-bold">{label}</span><span className="flex flex-col text-soft @md:mt-0.5 @md:flex-row @md:gap-x-3"><span className="max-w-full min-w-0 truncate">{x.product}</span><b className="amount shrink-0 text-ink">{formatXaf(x.priceXaf, lang)}</b></span></span>
                <ChevronRight className="size-6 shrink-0 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
              </Link></li>); })}
          </ul>
        </Section>
      )}
      <ul className="grid grid-cols-2 border-y border-line sm:grid-cols-4">
        {stats.map((s, i) => (
          <li key={s.href} className={`border-line ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
            <Link href={s.href} className={`flex h-full flex-col py-3.5 pr-2 transition-colors hover:bg-sunken active:bg-sunken ${i % 2 ? "pl-4" : i ? "sm:pl-4" : ""}`}><span className={`amount text-3xl leading-tight ${s.alert ? "text-alert-ink" : ""}`}><Count n={s.n} /></span><span className="text-soft">{s.label}</span></Link>
          </li>
        ))}
      </ul>
      <Section title={t("Transactions récentes", "Recent deals")}>
        {d.recent.length ? <ul className="divide-y divide-line">{d.recent.map((x) => <DealItem key={x.id} d={x} lang={lang} t={t} />)}</ul>
          : <Empty title={t("Ta première transaction t'attend", "Your first deal awaits")}>{t("Tu vends quelque chose ? Crée une transaction et envoie le lien. Tu achètes ? Ouvre le lien du vendeur.", "Selling something? Create a deal and send the link. Buying? Open the seller's link.")}</Empty>}
      </Section>
    </div>
  );
}
