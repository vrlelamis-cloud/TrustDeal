import { ReasonAction } from "@/components/admin-ui";
import { SearchBox, Table } from "@/components/table";
import { PageTitle, Pager, Pill } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { i18n, pageParam, requireAdmin } from "@/server/page";
import { listUsers } from "@/server/services/admin";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const admin = await requireAdmin("USERS_READ");
  const { t, lang } = await i18n();
  const sp = await searchParams, q = String(sp.q ?? "").slice(0, 80);
  const r = await listUsers(q, pageParam(sp.page));
  const st = { ACTIVE: t("Actif", "Active"), SUSPENDED: t("Suspendu", "Suspended"), DELETED: t("Supprimé", "Deleted") };
  return <><PageTitle title={`${t("Utilisateurs", "Users")} (${r.total})`} /><SearchBox q={q} label={t("Nom ou email", "Name or email")} button={t("Chercher", "Search")} />
    <Table empty={t("Aucun utilisateur trouvé.", "No users found.")} head={[t("Nom", "Name"), t("Statut", "Status"), "TrustScore", t("Ventes / achats", "Sales / purchases"), t("Inscrit le", "Joined"), "Action"]} rows={r.items.map((u) => ({ key: u.id, cells: [
      <div key="n"><b>{u.firstName} {u.lastName}</b>{u.isDemo && <> <Pill tone="amber">{t("fictif", "fake")}</Pill></>}{u.role === "ADMIN" && <> <Pill tone="blue">admin</Pill></>}<br /><span className="text-soft">{u.email}</span></div>,
      <Pill key="s" tone={u.status === "ACTIVE" ? "green" : u.status === "SUSPENDED" ? "red" : "grey"}>{st[u.status]}</Pill>, u.trustScore?.score ?? 0, `${u._count.sales} / ${u._count.purchases}`, formatDate(u.createdAt, lang),
      admin.permissions.includes("USERS_SUSPEND") && u.role === "USER" && u.status !== "DELETED" ? (u.status === "ACTIVE" ? <ReasonAction key="a" open={t("Suspendre", "Suspend")} path={`/admin/users/${u.id}/suspend`} options={[{ label: t("Suspendre le compte", "Suspend account"), variant: "danger" }]} /> : <ReasonAction key="a" open={t("Réactiver", "Reactivate")} path={`/admin/users/${u.id}/reactivate`} options={[{ label: t("Réactiver le compte", "Reactivate account") }]} />) : "",
    ] }))} />
    <Pager page={r.page} pages={r.pages} href={(p) => `/admin/utilisateurs?q=${encodeURIComponent(q)}&page=${p}`} labels={[t("Précédent", "Previous"), t("Suivant", "Next")]} /></>;
}
