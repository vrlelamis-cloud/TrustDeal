import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Empty, Notice, PageTitle } from "@/components/ui";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { i18n, requireUser } from "@/server/page";
export const metadata = { title: "Messages de démo" };
/** Existe uniquement quand email ou SMS sont simulés. Chacun ne voit que ses propres messages. */
export default async function Page() {
  if (env().EMAIL_PROVIDER !== "sandbox" && env().SMS_PROVIDER !== "sandbox") notFound();
  const user = await requireUser();
  const { t, lang } = await i18n();
  const rows = await db.outboxMessage.findMany({ where: { userId: user.id, provider: "sandbox" }, orderBy: { createdAt: "desc" }, take: 30 });
  return (
    <>
      <PageTitle back="/profil" backLabel={t("Profil", "Profile")} title={t("Messages de démo", "Demo messages")} />
      <Notice tone="amber">{t("Ces emails et SMS sont simulés : rien n'a été envoyé.", "These emails and SMS are simulated: nothing was sent.")}</Notice>
      <ul className="mt-4 grid gap-3">{rows.map((m) => <li key={m.id}><Card><p className="text-sm text-soft">{m.channel}, {formatDateTime(m.createdAt, lang)}</p><p className="font-bold">{m.subject}</p><p>{m.body}</p>{m.link && <Link href={m.link.replace(env().APP_URL, "")} className="mt-1 inline-flex min-h-11 items-center font-semibold text-primary-strong underline">{t("Ouvrir le lien", "Open the link")}</Link>}</Card></li>)}</ul>
      {!rows.length && <div className="mt-4"><Empty title={t("Aucun message", "No messages")} /></div>}
    </>
  );
}
