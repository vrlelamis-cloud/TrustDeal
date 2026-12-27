import Link from "next/link";
import { DealItem } from "@/components/deal";
import { ButtonLink, Card, Empty, PageTitle, Pager } from "@/components/ui";
import { i18n, pageParam, requireUser } from "@/server/page";
import { listTransactions, type ListFilter } from "@/server/services/transactions";

export const metadata = { title: "Transactions" };
export default async function Page({ searchParams }: { searchParams: Promise<{ filtre?: string; page?: string }> }) {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const q = await searchParams;
  const tabs: [ListFilter, string][] = [["all", t("Toutes", "All")], ["open", t("En cours", "In progress")], ["sales", t("Mes ventes", "My sales")], ["purchases", t("Mes achats", "My purchases")]];
  const filter = tabs.find(([k]) => k === q.filtre)?.[0] ?? "all";
  const r = await listTransactions(user, filter, pageParam(q.page));
  return (
    <>
      <PageTitle title={t("Mes transactions", "My deals")} />
      <nav aria-label={t("Filtrer", "Filter")} className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {tabs.map(([k, l]) => <Link key={k} href={`/transactions?filtre=${k}`} aria-current={k === filter ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 font-semibold transition duration-200 active:scale-95 ${k === filter ? "bg-ink text-page" : "bg-surface shadow-lift"}`}>{l}</Link>)}
      </nav>
      {r.items.length ? <Card><ul className="divide-y divide-line">{r.items.map((d) => <DealItem key={d.id} d={d} lang={lang} t={t} />)}</ul></Card>
        : <Empty title={t("Aucune transaction ici", "No deals here")} action={<ButtonLink href="/transactions/nouvelle">{t("Nouvelle transaction", "New deal")}</ButtonLink>} />}
      <Pager page={r.page} pages={r.pages} href={(p) => `/transactions?filtre=${filter}&page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} />
    </>
  );
}
