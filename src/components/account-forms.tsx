"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ReportReason } from "@/generated/prisma/enums";
import { pick, REPORT_REASON } from "@/lib/labels";
import { useSubmit } from "./api-client";
import { Area, Check, Choices, Field, FormError, PhotoPicker } from "./form";
import { useI18n } from "./i18n-provider";
import { LangSwitch } from "./prefs";
import { Button, Notice } from "./ui";

export function LogoutButton() {
  const { t } = useI18n();
  const { busy, run } = useSubmit();
  return <Button variant="ghost" className="w-full" busy={busy} onClick={() => run(async (call) => { await call("/auth/logout", { body: {} }); try { localStorage.removeItem("td_draft"); } catch { /* stockage bloqué */ } window.location.assign("/connexion"); })}>{t("Se déconnecter", "Log out")}</Button>;
}
export function ProfileForm({ initial }: { initial: { firstName: string; lastName: string; city: string; bio: string } }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [v, set] = useState(initial), [ok, setOk] = useState(false);
  const f = (k: keyof typeof v) => ({ value: v[k], error: fields[k], onChange: (e: { target: { value: string } }) => { setOk(false); set({ ...v, [k]: e.target.value }); } });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/me", { method: "PATCH", body: v }); setOk(true); router.refresh(); }); }}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-x-3 gap-y-4"><Field label={t("Prénom", "First name")} {...f("firstName")} /><Field label={t("Nom", "Last name")} {...f("lastName")} /></div>
      <Field label={t("Ville", "City")} {...f("city")} />
      <Area label={t("Présentation", "About you")} rows={2} maxLength={300} {...f("bio")} />
      <FormError error={error} />{ok && <Notice tone="green">{t("Profil enregistré.", "Profile saved.")}</Notice>}
      <Button busy={busy}>{t("Enregistrer", "Save")}</Button>
    </form>
  );
}
export function ResendEmail() {
  const { t } = useI18n();
  const { busy, error, run } = useSubmit();
  const [ok, setOk] = useState(false);
  if (ok) return <Notice tone="green">{t("Nouveau lien envoyé.", "New link sent.")}</Notice>;
  return <div className="grid gap-2"><FormError error={error} /><Button variant="secondary" busy={busy} onClick={() => run(async (call) => { await call("/auth/resend-verification", { body: {} }); setOk(true); })}>{t("Renvoyer le lien", "Resend the link")}</Button></div>;
}
export function PhoneForm() {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [phone, setPhone] = useState(""), [code, setCode] = useState(""), [sent, setSent] = useState(false);
  return (
    <form noValidate className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { if (!sent) { await call("/me/phone/request", { body: { phone } }); setSent(true); } else { await call("/me/phone/verify", { body: { phone, code } }); router.refresh(); } }); }}>
      <Field label={t("Numéro", "Number")} type="tel" placeholder="6 70 00 00 00" value={phone} disabled={sent} error={fields.phone} onChange={(e) => setPhone(e.target.value)} />
      {sent && <Field label={t("Code reçu", "Code received")} inputMode="numeric" maxLength={6} value={code} error={fields.code} onChange={(e) => setCode(e.target.value)} />}
      <FormError error={error} />
      <Button variant="secondary" busy={busy}>{sent ? t("Vérifier le code", "Check the code") : t("Recevoir un code", "Get a code")}</Button>
    </form>
  );
}
export function IdentityForm({ demo }: { demo: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [ids, setIds] = useState<string[]>([]);
  return (
    <div className="grid gap-3">
      {demo && <Notice tone="red" title={t("N'envoie pas ta vraie pièce", "Do not send your real ID")}>{t("Nous sommes en démo : utilise une image fictive.", "This is a demo: use a fake image.")}</Notice>}
      <PhotoPicker label={t("Photo de la pièce", "Photo of the document")} purpose="IDENTITY_DOCUMENT" ids={ids} onChange={setIds} max={1} />
      <FormError error={error} />
      <Button variant="secondary" disabled={!ids.length} busy={busy} onClick={() => run(async (call) => { await call("/me/identity", { body: { documentId: ids[0] } }); router.refresh(); })}>{t("Demander le contrôle", "Request a review")}</Button>
    </div>
  );
}
export function SettingsForm({ emailNotifications }: { emailNotifications: boolean }) {
  const { t } = useI18n();
  const { error, run } = useSubmit();
  const [on, setOn] = useState(emailNotifications);
  return (
    <div className="grid gap-3">
      <Check checked={on} onChange={(v) => { setOn(v); void run((call) => call("/me", { method: "PATCH", body: { emailNotifications: v } })); }}>{t("Recevoir aussi les notifications par email", "Also receive notifications by email")}</Check>
      <FormError error={error} />
    </div>
  );
}
export function AccountLang() {
  const { run } = useSubmit();
  return <LangSwitch onChange={(locale) => void run((call) => call("/me", { method: "PATCH", body: { locale } }))} />;
}
export function PasswordForm() {
  const { t } = useI18n();
  const { busy, error, fields, run } = useSubmit();
  const [currentPassword, setC] = useState(""), [newPassword, setN] = useState(""), [ok, setOk] = useState(false);
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setOk(false); void run(async (call) => { await call("/me/password", { body: { currentPassword, newPassword } }); setOk(true); setC(""); setN(""); }); }}>
      <Field label={t("Mot de passe actuel", "Current password")} type="password" autoComplete="current-password" value={currentPassword} error={fields.currentPassword} onChange={(e) => setC(e.target.value)} />
      <Field label={t("Nouveau mot de passe", "New password")} type="password" autoComplete="new-password" value={newPassword} error={fields.newPassword} onChange={(e) => setN(e.target.value)} />
      <FormError error={error} />{ok && <Notice tone="green">{t("Mot de passe changé. Tes autres appareils sont déconnectés.", "Password changed. Your other devices are logged out.")}</Notice>}
      <Button variant="secondary" busy={busy}>{t("Changer le mot de passe", "Change password")}</Button>
    </form>
  );
}
export function DeleteAccount() {
  const { t } = useI18n();
  const { busy, error, run } = useSubmit();
  const [open, setOpen] = useState(false), [password, setP] = useState("");
  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)}>{t("Supprimer mon compte", "Delete my account")}</Button>;
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/me", { method: "DELETE", body: { password } }); window.location.assign("/bienvenue"); }); }}>
      <Notice tone="red" title={t("Suppression définitive", "Permanent deletion")}>{t("Ton nom, ton email et ton téléphone sont effacés. L'historique des paiements reste, sans ton nom.", "Your name, email and phone are erased. Payment history remains, without your name.")}</Notice>
      <Field label={t("Mot de passe", "Password")} type="password" autoComplete="current-password" value={password} onChange={(e) => setP(e.target.value)} />
      <FormError error={error} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Garder mon compte", "Keep my account")}</Button><Button variant="danger" busy={busy}>{t("Supprimer", "Delete")}</Button></div>
    </form>
  );
}
export function MarkAllRead() {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, run } = useSubmit();
  return <Button variant="ghost" busy={busy} onClick={() => run(async (call) => { await call("/notifications/read", { body: {} }); router.refresh(); })}>{t("Tout marquer comme lu", "Mark all as read")}</Button>;
}
export function NotificationLink({ id, href, unread, children }: { id: string; href: string; unread: boolean; children: React.ReactNode }) {
  const router = useRouter();
  return <a href={href} onClick={(e) => { e.preventDefault(); void (async () => { if (unread) await fetch("/api/v1/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {}); router.push(href); router.refresh(); })(); }} className={`relative block py-4 pr-1 transition-colors hover:bg-sunken/60 ${unread ? "pl-5 before:absolute before:top-[1.45rem] before:left-0 before:size-2.5 before:rounded-full before:bg-ink" : ""}`}>{children}</a>;
}
export function ReportForm({ transactionId, score }: { transactionId?: string; score: boolean }) {
  const { t, lang } = useI18n();
  const { busy, error, fields, run } = useSubmit();
  const [reason, setReason] = useState<ReportReason | "">(score ? "TRUSTSCORE_CORRECTION" : ""), [description, setD] = useState(""), [ok, setOk] = useState(false);
  if (ok) return <Notice tone="green" title={t("Signalement envoyé", "Report sent")}>{t("L'équipe va l'examiner.", "The team will review it.")}</Notice>;
  const options = (Object.keys(REPORT_REASON) as ReportReason[]).filter((r) => (transactionId ? r !== "TRUSTSCORE_CORRECTION" : true)).map((value) => ({ value, label: pick(REPORT_REASON[value], lang) }));
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/reports", { body: { reason: reason || undefined, description, transactionId } }); setOk(true); }); }}>
      {!score && <Choices<ReportReason> legend={t("Motif", "Reason")} value={reason} onChange={setReason} options={options} error={fields.reason} />}
      <Area label={score ? t("Quelle information est fausse ?", "Which information is wrong?") : t("Explique la situation", "Explain the situation")} value={description} error={fields.description} maxLength={1000} onChange={(e) => setD(e.target.value)} />
      <FormError error={error} />
      <Button busy={busy}>{t("Envoyer", "Send")}</Button>
    </form>
  );
}
