import Link from "next/link";
import { Card, PageTitle, Section } from "@/components/ui";
import { isDirectMode } from "@/lib/env";
import { formatDateTime, formatXaf } from "@/lib/format";
import { statusLabel } from "@/lib/labels";
import { ALERTS, recentAlerts, type AlertKind } from "@/server/alerts";
import { i18n, requireAdmin } from "@/server/page";
import { stats } from "@/server/services/admin";
export default async function Page() {
  const admin = await requireAdmin();
  const { t, lang } = await i18n();
  if (!admin.permissions.includes("TRANSACTIONS_READ")) return <PageTitle title="Administration">{t("Choisis une rubrique ci-dessus.", "Choose a section above.")}</PageTitle>;
  const direct = isDirectMode();
  const [s, alerts] = await Promise.all([stats(), admin.permissions.includes("AUDIT_READ") ? recentAlerts() : []]);
  const max = Math.max(1, ...s.byStatus.map((x) => x.count));
  const small: [string, number, string][] = [[t("Utilisateurs", "Users"), s.users, "/admin/utilisateurs"], [t("Transactions", "Deals"), s.transactions, "/admin/transactions"], [t("Transactions terminées", "Completed deals"), s.completed, "/admin/transactions"], [t("Litiges ouverts", "Open disputes"), s.disputes, "/admin/litiges"], [t("Signalements à traiter", "Reports to review"), s.reports, "/admin/signalements"], ...(direct ? [] : [[t("Identités à contrôler", "Identities to review"), s.identities, "/admin/identites"] as [string, number, string]])];
  return (
    <div className="grid gap-8">
      <PageTitle title={t("Tableau de bord", "Dashboard")}>{t("Chiffres lus dans la base au chargement de la page.", "Figures read from the database when the page loads.")}</PageTitle>
      <Card className={alerts.length ? "border-wait-ink" : ""}><h2 id="alertes" className="text-xl">{t("Alertes de sécurité", "Security alerts")}</h2>{alerts.length
        ? <ul className="mt-2 divide-y divide-line">{alerts.map((a) => { const k = ALERTS[a.action.slice(6) as AlertKind]; return <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5"><span className="font-semibold">{t(k.fr, k.en)}</span><span className="text-[0.95rem] text-soft">{formatDateTime(a.createdAt, lang)}</span></li>; })}</ul>
        : <p className="mt-1 text-soft">{t("Rien à signaler.", "Nothing to report.")}</p>}</Card>
      <div className="grid gap-6 border-t-2 border-ink pt-4 md:grid-cols-2">
        <div><p className="text-soft">{direct ? t("Valeur des ventes terminées", "Value of completed deals") : t("Volume des transactions payées", "Volume of paid deals")}</p><p className="amount text-3xl sm:text-4xl">{formatXaf(direct ? s.declaredXaf : s.volumeXaf, lang)}</p><p className="text-[0.95rem] text-soft">{direct ? t("Montants déclarés, non vérifiés par TrustDeal.", "Declared amounts, not checked by TrustDeal.") : t("Prix des produits, hors livraison, remboursements exclus.", "Item prices, excluding delivery and refunds.")}</p></div>
        {!direct && <div><p className="text-soft">{t("Commissions calculées", "Calculated fees")}</p><p className="amount text-3xl sm:text-4xl">{formatXaf(s.commissionsXaf, lang)}</p><p className="text-[0.95rem] text-soft">{t("Sur les transactions terminées.", "On completed deals.")}</p></div>}
      </div>
      <ul className="grid grid-cols-2 gap-px overflow-hidden border-y border-line bg-line md:grid-cols-3">{small.map(([l, n, h]) => <li key={l} className={`bg-page ${direct ? "last:col-span-2" : ""}`}><Link href={h} className="block h-full px-4 py-3.5 transition-colors hover:bg-sunken"><span className="amount block text-3xl leading-tight">{n}</span><span className="text-soft">{l}</span></Link></li>)}</ul>
      <Section title={t("Transactions par étape", "Deals by stage")}><div className="mt-4">{s.byStatus.length ? <ul className="grid gap-2.5">{[...s.byStatus].sort((a, b) => b.count - a.count).map((x) => <li key={x.status} className="grid grid-cols-[11rem_1fr_2rem] items-center gap-3 max-sm:grid-cols-[1fr_2rem]"><span>{statusLabel(x.status, direct, lang)}</span><span className="h-2.5 rounded bg-sunken max-sm:order-3 max-sm:col-span-2" aria-hidden><span className="block h-full rounded bg-primary" style={{ width: `${(x.count / max) * 100}%` }} /></span><span className="amount text-right">{x.count}</span></li>)}</ul> : <p className="text-soft">{t("Aucune transaction.", "No deals.")}</p>}</div></Section>
    </div>
  );
}
