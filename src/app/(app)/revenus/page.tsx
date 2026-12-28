import Link from "next/link";
import { Empty, PageTitle, Section } from "@/components/ui";
import { formatDate, formatXaf } from "@/lib/format";
import { PAYMENT_STATUS, pick } from "@/lib/labels";
import { i18n, requireUser } from "@/server/page";
import { revenues } from "@/server/services/transactions";
export const metadata = { title: "Mes revenus" };
export default async function Page() {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const r = await revenues(user);
  return (
    <div className="grid gap-8">
      <PageTitle back="/profil" backLabel={t("Profil", "Profile")} title={t("Mes revenus", "My earnings")} />
      <dl className="-mt-4 grid gap-4 border-t-2 border-ink pt-4 sm:grid-cols-2">
        <div><dt className="text-soft">{t("Déjà versé", "Paid out")}</dt><dd className="amount text-4xl text-safe-ink">{formatXaf(r.paidXaf, lang)}</dd></div>
        <div><dt className="text-soft">{t("Gardé par le partenaire pour tes ventes en cours", "Held by the partner for your open sales")}</dt><dd className="amount text-2xl">{formatXaf(r.heldXaf, lang)}</dd></div>
      </dl>
      {r.rows.length ? <Section title={t("Versements", "Payouts")}><ul className="divide-y divide-line">{r.rows.map((p) => <li key={p.id}><Link href={`/transactions/${p.transaction.id}`} className="flex min-h-16 items-center justify-between gap-3 py-3"><span className="min-w-0"><span className="line-clamp-1 font-semibold">{p.transaction.product.name}</span><span className="text-[0.95rem] text-soft">{formatDate(p.createdAt, lang)}, {pick(PAYMENT_STATUS[p.status], lang).toLowerCase()}</span></span><span className="amount">{formatXaf(p.amountXaf, lang)}</span></Link></li>)}</ul></Section>
        : <Empty title={t("Aucun versement", "No payouts")}>{t("Tes versements apparaissent quand un acheteur confirme la réception.", "Payouts appear when a buyer confirms delivery.")}</Empty>}
    </div>
  );
}
