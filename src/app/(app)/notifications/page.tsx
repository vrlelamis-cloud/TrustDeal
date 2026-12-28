import { MarkAllRead, NotificationLink } from "@/components/account-forms";
import { Empty, PageTitle } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { i18n, requireUser } from "@/server/page";
import { listNotifications } from "@/server/services/misc";

export const metadata = { title: "Notifications" };
export default async function Page() {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const rows = await listNotifications(user);
  return (
    <>
      <PageTitle title="Notifications" />
      {rows.some((n) => !n.readAt) && <div className="mb-4"><MarkAllRead /></div>}
      {rows.length ? <ul className="divide-y divide-line border-t-2 border-ink">{rows.map((n) => (
        <li key={n.id}><NotificationLink id={n.id} href={n.link} unread={!n.readAt}>
          <p className="flex items-start justify-between gap-3"><span className="font-bold">{n.title}</span>{!n.readAt && <span className="shrink-0 text-sm font-semibold">{t("Non lu", "Unread")}</span>}</p>
          <p className="text-soft">{n.message}</p><p className="mt-1 text-[0.95rem] text-soft">{formatDateTime(n.createdAt, lang)}</p>
        </NotificationLink></li>))}</ul> : <Empty title={t("Aucune notification", "No notifications")}>{t("Tu seras prévenu ici à chaque étape d'une transaction.", "You will be told here at each step of a deal.")}</Empty>}
    </>
  );
}
