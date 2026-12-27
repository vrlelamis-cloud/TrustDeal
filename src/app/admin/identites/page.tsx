import { ReasonAction } from "@/components/admin-ui";
import { Card, Empty, Notice, PageTitle } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { i18n, requireAdmin } from "@/server/page";
import { pendingIdentities } from "@/server/services/admin";
export default async function Page() {
  await requireAdmin("IDENTITY_REVIEW");
  const { t, lang } = await i18n();
  const rows = await pendingIdentities();
  return <><PageTitle title={t("Identités à contrôler", "Identities to review")} /><Notice tone="amber">{t("Contrôle visuel seulement : ce n'est pas une vérification officielle. Chaque ouverture d'image est tracée. L'image est effacée après ta décision.", "Visual check only: this is not an official verification. Each image view is logged. The image is deleted after your decision.")}</Notice>
    <div className="mt-4">{rows.length ? <ul className="grid gap-3 md:grid-cols-2">{rows.map((v) => <li key={v.id}><Card className="grid gap-3"><div><b>{v.user.firstName} {v.user.lastName}</b><p className="text-soft">{v.user.email}, {formatDateTime(v.createdAt, lang)}</p></div><a className="inline-flex min-h-11 items-center font-semibold text-primary-strong underline" href={`/api/v1/files/${v.documentId}`} target="_blank">{t("Voir la pièce", "View document")}</a><ReasonAction path={`/admin/verifications/${v.id}`} options={[{ label: t("Accepter", "Approve"), body: { decision: "APPROVED" }, variant: "safe" }, { label: t("Refuser", "Reject"), body: { decision: "REJECTED" }, variant: "danger" }]} /></Card></li>)}</ul> : <Empty title={t("Rien à contrôler", "Nothing to review")} />}</div></>;
}
