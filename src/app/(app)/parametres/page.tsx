import Link from "next/link";
import { AccountLang, DeleteAccount, PasswordForm, SettingsForm } from "@/components/account-forms";
import { ThemeChoice } from "@/components/prefs";
import { PageTitle, Section } from "@/components/ui";
import { i18n, requireUser } from "@/server/page";
export const metadata = { title: "Paramètres" };
export default async function Page() {
  const user = await requireUser();
  const { t } = await i18n();
  return (
    <div className="grid gap-8">
      <PageTitle back="/profil" backLabel={t("Profil", "Profile")} title={t("Paramètres", "Settings")} />
      <section className="-mt-4 border-t-2 border-ink pt-2"><div className="flex items-center justify-between"><h2 className="text-xl">{t("Langue", "Language")}</h2><AccountLang /></div><div className="mt-2 border-t border-line pt-4"><ThemeChoice /></div></section>
      <Section title="Notifications"><div className="mt-3"><SettingsForm emailNotifications={user.emailNotifications} /></div></Section>
      <Section title={t("Mot de passe", "Password")}><div className="mt-4"><PasswordForm /></div></Section>
      <Section title={t("Documents", "Documents")}><ul className="mt-1 divide-y divide-line">{[["/conditions", t("Conditions d'utilisation", "Terms of use")], ["/confidentialite", t("Confidentialité", "Privacy")]].map(([h, l]) => <li key={h}><Link className="flex min-h-13 items-center font-semibold underline underline-offset-4" href={h}>{l}</Link></li>)}</ul></Section>
      <details className="border-y border-line py-1"><summary className="flex min-h-12 items-center font-semibold">{t("Options avancées", "Advanced options")}</summary><div className="mt-2 grid gap-3 pb-4"><DeleteAccount /></div></details>
    </div>
  );
}
