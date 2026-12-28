import { DealItem } from "@/components/deal";
import { Empty, PageTitle, Pager } from "@/components/ui";
import { i18n, pageParam, requireUser } from "@/server/page";
import { listTransactions } from "@/server/services/transactions";

export const metadata = { title: "Historique" };
export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const r = await listTransactions(user, "closed", pageParam((await searchParams).page));
  return (
    <>
      <PageTitle back="/accueil" backLabel={t("Accueil", "Home")} title={t("Historique", "History")}>{t("Tes transactions terminées, annulées ou remboursées.", "Your completed, cancelled or refunded deals.")}</PageTitle>
      {r.items.length ? <ul className="divide-y divide-line border-t-2 border-ink">{r.items.map((d) => <DealItem key={d.id} d={d} lang={lang} t={t} />)}</ul> : <Empty title={t("Rien pour le moment", "Nothing yet")}>{t("Une transaction apparaît ici quand elle est close.", "A deal appears here once it is closed.")}</Empty>}
      <Pager page={r.page} pages={r.pages} href={(p) => `/historique?page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} />
    </>
  );
}
