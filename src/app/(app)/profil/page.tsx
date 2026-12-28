import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { IdentityForm, LogoutButton, PhoneForm, ProfileForm, ResendEmail } from "@/components/account-forms";
import { InstallApp } from "@/components/app-status";
import { ScoreRing } from "@/components/score-ring";
import { ButtonLink, Notice, PageTitle, Pill, Section } from "@/components/ui";
import { db } from "@/lib/db";
import { env, isDemoMode, isDirectMode } from "@/lib/env";
import { smsAvailable } from "@/server/notify/outbox";
import { i18n, requireUser } from "@/server/page";
import { getTrustScore } from "@/server/services/trustscore";

export const metadata = { title: "Profil" };
export default async function Page() {
  const user = await requireUser();
  const { t } = await i18n();
  const [trust, identity] = await Promise.all([getTrustScore(user.id), db.userVerification.findFirst({ where: { userId: user.id, type: "IDENTITY" }, orderBy: { createdAt: "desc" } })]);
  const demo = isDemoMode(), mailbox = env().EMAIL_PROVIDER === "sandbox" || env().SMS_PROVIDER === "sandbox";
  const links: [string, string][] = [["/revenus", t("Mes revenus", "My earnings")], ["/historique", t("Historique", "History")], ["/litiges", t("Centre des litiges", "Dispute centre")], ["/parametres", t("Paramètres", "Settings")], ["/aide", t("Questions fréquentes", "Common questions")], ["/signaler", t("Contacter l'équipe", "Contact the team")], ...(mailbox ? [["/demo/messages", t("Mes emails et SMS de démo", "My demo emails and SMS")] as [string, string]] : []), ...(user.role === "ADMIN" ? [["/admin", t("Administration", "Administration")] as [string, string]] : [])];
  return (
    <div className="grid gap-9">
      <div>
        <PageTitle title={`${user.firstName} ${user.lastName}`}>{user.email}</PageTitle>
        <div className="flex flex-wrap items-center gap-5"><ScoreRing score={trust.score} size={112} /><div className="grid gap-2"><h2 className="text-xl">TrustScore</h2><ButtonLink href="/trustscore" variant="ghost">{t("Comprendre", "Understand")}</ButtonLink></div></div>
      </div>
      <InstallApp />
      <ul className="divide-y divide-line border-t-2 border-b border-t-ink border-b-line">{links.map(([h, l]) => <li key={h}><Link href={h} className="group flex min-h-14 items-center justify-between font-semibold">{l}<ChevronRight className="size-5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden /></Link></li>)}</ul>
      <Section title={t("Vérifications", "Verifications")} className="grid gap-5">
        <section className="grid gap-2"><h3 className="flex flex-wrap items-center justify-between gap-x-3 text-lg">Email {user.emailVerifiedAt ? <Pill tone="green">{t("Confirmé", "Confirmed")}</Pill> : <Pill tone="amber">{t("À confirmer", "To confirm")}</Pill>}</h3>
          {!user.emailVerifiedAt && <>{mailbox && <Notice>{t("En démo, le lien n'est pas envoyé dans ta vraie boîte.", "In demo mode, the link is not sent to your real inbox.")} <Link href="/demo/messages" className="font-bold underline">{t("Lire mes messages de démo", "Read my demo messages")}</Link></Notice>}<ResendEmail /></>}
        </section>
        {!isDirectMode() && <><section className="grid gap-2 border-t border-line pt-4"><h3 className="flex flex-wrap items-center justify-between gap-x-3 text-lg">{t("Téléphone", "Phone")} {user.phoneVerifiedAt ? <Pill tone="green">{t("Confirmé", "Confirmed")}</Pill> : <Pill>{t("Non confirmé", "Not confirmed")}</Pill>}</h3>
          {!user.phoneVerifiedAt && (smsAvailable() ? <PhoneForm /> : <p className="text-soft">{t("La vérification par SMS n'est pas encore disponible.", "SMS verification is not available yet.")}</p>)}
        </section>
        <section className="grid gap-2 border-t border-line pt-4"><h3 className="flex flex-wrap items-center justify-between gap-x-3 text-lg">{t("Identité", "Identity")} {identity?.status === "APPROVED" ? <Pill tone="green">{t("Contrôlée", "Reviewed")}</Pill> : identity?.status === "PENDING" ? <Pill tone="amber">{t("En attente", "Pending")}</Pill> : <Pill>{t("Non contrôlée", "Not reviewed")}</Pill>}</h3>
          <p className="text-soft">{t("Facultatif. Une personne de l'équipe regarde ta pièce ; l'image est effacée ensuite.", "Optional. A team member looks at your document; the image is then deleted.")}</p>
          {identity?.status === "REJECTED" && <Notice tone="red" title={t("Pièce non acceptée", "Document not accepted")}>{identity.rejectReason}</Notice>}
          {(!identity || identity.status === "REJECTED") && <IdentityForm demo={demo} />}
        </section></>}
      </Section>
      <Section title={t("Mes informations", "My details")}><div className="mt-4"><ProfileForm initial={{ firstName: user.firstName, lastName: user.lastName, city: user.city ?? "", bio: user.bio ?? "" }} /></div></Section>
      <LogoutButton />
    </div>
  );
}
