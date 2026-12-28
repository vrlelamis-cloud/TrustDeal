import Link from "next/link";
import { DealItem } from "@/components/deal";
import { ButtonLink, Empty, PageTitle, Pager } from "@/components/ui";
import { i18n, pageParam, requireUser } from "@/server/page";
import { listTransactions, type ListFilter } from "@/server/services/transactions";

export const metadata = { title: "Transactions" };
export default async function Page({ searchParams }: { searchParams: Promise<{ filtre?: string; page?: string }> }) {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const q = await searchParams;
  const tabs: [ListFilter, string][] = [["all", t("Toutes", "All")], ["open", t("En cours", "In progress")], ["sales", t("Ventes", "Sales")], ["purchases", t("Achats", "Purchases")]];
  const filter = tabs.find(([k]) => k === q.filtre)?.[0] ?? "all";
  const r = await listTransactions(user, filter, pageParam(q.page));
  return (
    <>
      <PageTitle title={t("Mes transactions", "My deals")} />
      <nav aria-label={t("Filtrer", "Filter")} className="mb-5 flex flex-wrap gap-1.5 sm:gap-2">
        {tabs.map(([k, l]) => <Link key={k} href={`/transactions?filtre=${k}`} aria-current={k === filter ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-2.5 font-semibold min-[24rem]:px-3 sm:px-4 transition duration-200 active:scale-95 ${k === filter ? "bg-ink text-page" : "border border-field hover:bg-sunken"}`}>{l}</Link>)}
      </nav>
      {r.items.length ? <ul className="divide-y divide-line border-t-2 border-ink">{r.items.map((d) => <DealItem key={d.id} d={d} lang={lang} t={t} />)}</ul>
        : <Empty title={t("Aucune transaction ici", "No deals here")} action={<ButtonLink href="/transactions/nouvelle">{t("Nouvelle transaction", "New deal")}</ButtonLink>} />}
      <Pager page={r.page} pages={r.pages} href={(p) => `/transactions?filtre=${filter}&page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} />
    </>
  );
}
