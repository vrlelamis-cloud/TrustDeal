import Link from "next/link";
import { Empty, PageTitle, Pill } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { DISPUTE_STATUS, pick, REASON } from "@/lib/labels";
import { i18n, requireUser } from "@/server/page";
import { listDisputes } from "@/server/services/disputes";

export const metadata = { title: "Centre des litiges" };
export default async function Page() {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const rows = await listDisputes(user);
  return (
    <>
      <PageTitle back="/accueil" backLabel={t("Accueil", "Home")} title={t("Centre des litiges", "Dispute centre")}>{t("Un litige s'ouvre depuis la page de la transaction concernée.", "Open a dispute from the page of the deal concerned.")}</PageTitle>
      {rows.length ? <ul className="divide-y divide-line border-t-2 border-ink">{rows.map((d) => (
        <li key={d.id}><Link href={`/litiges/${d.id}`} className="block py-4 hover:bg-sunken/60"><p className="font-bold">{d.product}</p><p className="mb-2 text-soft">{pick(REASON[d.reason], lang)}, {formatDate(d.createdAt, lang)}</p><Pill tone={d.status === "RESOLVED" || d.status === "CLOSED" ? "grey" : "red"}>{pick(DISPUTE_STATUS[d.status], lang)}</Pill></Link></li>))}</ul>
        : <Empty title={t("Aucun litige", "No disputes")}>{t("Tout se passe bien de ce côté.", "All good on this side.")}</Empty>}
    </>
  );
}
