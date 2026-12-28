import { ScoreRing } from "@/components/score-ring";
import { ButtonLink, PageTitle, Section } from "@/components/ui";
import { isDirectMode } from "@/lib/env";
import { i18n, requireUser } from "@/server/page";
import { getTrustScore } from "@/server/services/trustscore";
export const metadata = { title: "TrustScore" };
export default async function Page() {
  const user = await requireUser();
  const { t, lang } = await i18n();
  const { score, factors: f } = await getTrustScore(user.id);
  const direct = isDirectMode(), yes = (b: boolean) => (b ? t("oui", "yes") : t("non", "no"));
  const rows = [
    [t("Transactions réussies", "Successful deals"), f.deals, `${f.deals.count} ${f.deals.count > 1 ? t("terminées", "completed") : t("terminée", "completed")}. ${direct ? t("5 points chacune, jusqu'à 10. Plusieurs ventes avec la même personne comptent une fois.", "5 points each, up to 10. Several deals with the same person count once.") : t("3 points chacune, jusqu'à 10.", "3 points each, up to 10.")}`],
    [t("Avis vérifiés", "Verified reviews"), f.reviews, f.reviews.count ? `${f.reviews.average?.toLocaleString(lang, { maximumFractionDigits: 1 })}/5, ${f.reviews.count} ${t("avis. Plein effet à partir de 5 avis.", f.reviews.count > 1 ? "reviews. Full effect from 5 reviews." : "review. Full effect from 5 reviews.")}` : t("Aucun avis. Seul un acheteur ayant terminé une transaction peut noter.", "No reviews. Only a buyer who completed a deal can rate.")],
    ...(direct ? [] : [[t("Identité contrôlée", "Identity reviewed"), f.identity, yes(f.identity.verified)] as const]),
    direct ? [t("Email confirmé", "Confirmed email"), f.contact, yes(f.contact.email)] as const : [t("Contacts confirmés", "Confirmed contacts"), f.contact, `Email : ${yes(f.contact.email)}. ${t("Téléphone", "Phone")} : ${yes(f.contact.phone)}.`] as const,
    [t("Ancienneté", "Seniority"), f.seniority, `${f.seniority.months} ${t("mois. 1 point par mois, jusqu'à 10.", f.seniority.months === 1 ? "month. 1 point per month, up to 10." : "months. 1 point per month, up to 10.")}`],
  ] as const;
  return (
    <div className="grid gap-8">
      <PageTitle back="/profil" backLabel={t("Profil", "Profile")} title={t("Ton TrustScore", "Your TrustScore")}>{t("Un repère, pas une garantie. Vérifie toujours le produit avant de confirmer la réception.", "A guide, not a guarantee. Always check the item before confirming delivery.")}</PageTitle>
      <div><div className="grid justify-items-center"><ScoreRing score={score} size={208} /></div>
        <ul className="mt-7 grid gap-5">{rows.map(([label, x, detail]) => <li key={label}><p className="flex justify-between gap-3 font-semibold"><span>{label}</span><span>{x.points}/{x.max}</span></p><div className="my-1.5 h-2 rounded-full bg-line" aria-hidden><div style={{ width: `${(x.points / x.max) * 100}%` }}><div className="grow-x h-2 rounded-full bg-ink" /></div></div><p className="text-[0.95rem] text-soft">{detail}</p></li>)}</ul></div>
      <Section title={t("Et les litiges ?", "What about disputes?")}><p className="mt-1 text-soft">{t("Ils ne comptent pas dans le score. Tu ne perds aucun point en ouvrant un litige.", "They do not count in the score. You lose no points by opening a dispute.")}</p></Section>
      <ButtonLink variant="ghost" href="/signaler?motif=score">{t("Contester une information", "Correct a mistake")}</ButtonLink>
    </div>
  );
}
