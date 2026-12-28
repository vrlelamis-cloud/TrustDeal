import { PlatformSettings } from "@/components/admin-ui";
import { Card, PageTitle, Rows } from "@/components/ui";
import { env, isDirectMode } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { smsAvailable } from "@/server/notify/outbox";
import { i18n, requireAdmin } from "@/server/page";
import { listAdminActions } from "@/server/services/admin";
import { getSettings } from "@/server/settings";
export default async function Page() {
  await requireAdmin("SETTINGS_MANAGE");
  const { t, lang } = await i18n();
  const [s, history] = await Promise.all([getSettings(), listAdminActions("AppSetting", "platform")]);
  return <div className="grid gap-4 lg:grid-cols-2 lg:items-start"><Card><h1 className="mb-4 text-2xl">{t("Paramètres", "Settings")}</h1>{isDirectMode() && <p className="mb-4 rounded-sheet bg-sunken px-4 py-3">{t("Version officielle gratuite : la commission reste à 0 % tant qu'aucun prestataire de paiement n'est branché.", "Free official version: the fee stays at 0% until a payment provider is connected.")}</p>}<PlatformSettings key={JSON.stringify(s)} initial={s} /></Card>
    <div className="grid gap-4"><Card><h2 className="text-xl">{t("Services branchés", "Connected services")}</h2><Rows items={[[t("Paiement", "Payment"), env().PAYMENT_PROVIDER === "sandbox" ? t("Simulateur", "Simulator") : env().PAYMENT_PROVIDER === "direct" ? t("Direct, sans argent gardé", "Direct, no money held") : env().PAYMENT_PROVIDER], ["Email", env().EMAIL_PROVIDER === "sandbox" ? t("Simulateur", "Simulator") : "SMTP"], ["SMS", smsAvailable() ? t("Simulateur", "Simulator") : t("Désactivé", "Disabled")]]} /></Card>
      <Card><h2 className="text-xl">{t("Changements récents", "Recent changes")}</h2><ul className="divide-y divide-line">{history.map((a) => <li key={a.id} className="py-2.5">{a.reason}<p className="text-sm text-soft">{a.admin.firstName} {a.admin.lastName}, {formatDateTime(a.createdAt, lang)}</p></li>)}</ul>{!history.length && <p className="text-soft">{t("Aucun.", "None.")}</p>}</Card></div></div>;
}
