import Link from "next/link";
import { AccountLang, DeleteAccount, PasswordForm, SettingsForm } from "@/components/account-forms";
import { ThemeChoice } from "@/components/prefs";
import { Card, PageTitle } from "@/components/ui";
import { i18n, requireUser } from "@/server/page";
export const metadata = { title: "Paramètres" };
export default async function Page() {
  const user = await requireUser();
  const { t } = await i18n();
  return (
    <div className="grid gap-4">
      <PageTitle back="/profil" backLabel={t("Profil", "Profile")} title={t("Paramètres", "Settings")} />
      <Card><div className="flex items-center justify-between"><h2 className="text-lg">{t("Langue", "Language")}</h2><AccountLang /></div><div className="mt-3 border-t border-line pt-4"><ThemeChoice /></div></Card>
      <Card className="grid gap-3"><h2 className="text-lg">Notifications</h2><SettingsForm emailNotifications={user.emailNotifications} /></Card>
      <Card className="grid gap-4"><h2 className="text-lg">{t("Mot de passe", "Password")}</h2><PasswordForm /></Card>
      <Card className="grid gap-2"><h2 className="text-lg">{t("Documents", "Documents")}</h2><Link className="inline-flex min-h-11 items-center font-semibold text-primary-strong underline" href="/conditions">{t("Conditions d'utilisation", "Terms of use")}</Link><Link className="inline-flex min-h-11 items-center font-semibold text-primary-strong underline" href="/confidentialite">{t("Confidentialité", "Privacy")}</Link></Card>
      <Card><details><summary className="flex min-h-11 items-center text-lg font-bold">{t("Options avancées", "Advanced options")}</summary><div className="mt-3 grid gap-3"><DeleteAccount /></div></details></Card>
    </div>
  );
}
