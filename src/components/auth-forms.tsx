"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSubmit } from "./api-client";
import { Check, Field, FormError } from "./form";
import { useI18n } from "./i18n-provider";
import { Button, ButtonLink, Notice } from "./ui";

const linkCls = "font-semibold text-primary-strong underline decoration-2 underline-offset-4";
/** Chargement complet : la nouvelle session est prise en compte partout. */
const go = (to: string) => window.location.assign(to);

export function RegisterForm({ next }: { next: string }) {
  const { t } = useI18n();
  const { busy, error, fields, run, touch } = useSubmit();
  const [v, set] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [ok, setOk] = useState(false);
  const f = (k: keyof typeof v) => ({ value: v[k], error: fields[k], onChange: (e: { target: { value: string } }) => { set({ ...v, [k]: e.target.value }); touch(k); } });
  const submit = (e: FormEvent) => { e.preventDefault(); void run(async (call) => { await call("/auth/register", { body: { ...v, acceptTerms: ok } }); go(next); }); };
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("Prénom", "First name")} autoComplete="given-name" {...f("firstName")} />
        <Field label={t("Nom", "Last name")} autoComplete="family-name" {...f("lastName")} />
      </div>
      <Field label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" {...f("email")} />
      <Field label={t("Mot de passe", "Password")} type="password" autoComplete="new-password" hint={t("10 caractères minimum, avec un chiffre ou un symbole.", "At least 10 characters, with a digit or symbol.")} {...f("password")} />
      <Check checked={ok} onChange={(x) => { setOk(x); touch("acceptTerms"); }} error={fields.acceptTerms}>
        {t("J'accepte les", "I accept the")} <Link href="/conditions" className={linkCls}>{t("conditions", "terms")}</Link> {t("et la", "and the")} <Link href="/confidentialite" className={linkCls}>{t("politique de confidentialité", "privacy policy")}</Link>.
      </Check>
      <FormError error={error} />
      <Button busy={busy}>{t("Créer mon compte", "Create my account")}</Button>
      <p className="text-center text-soft">{t("Déjà inscrit ?", "Already registered?")} <Link className={linkCls} href={`/connexion?next=${encodeURIComponent(next)}`}>{t("Se connecter", "Log in")}</Link></p>
    </form>
  );
}

export function LoginForm({ next, sms }: { next: string; sms: boolean }) {
  const { t } = useI18n();
  const { busy, error, fields, run, setError } = useSubmit();
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [phone, setPhone] = useState(""), [code, setCode] = useState(""), [sent, setSent] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(async (call) => {
      if (mode === "email") { await call("/auth/login", { body: { email, password } }); go(next); }
      else if (!sent) setSent((await call<{ message: string }>("/auth/otp/request", { body: { phone } })).message);
      else { await call("/auth/otp/verify", { body: { phone, code } }); go(next); }
    });
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {mode === "email" ? (
        <>
          <Field label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} error={fields.email} onChange={(e) => setEmail(e.target.value)} />
          <Field label={t("Mot de passe", "Password")} type="password" autoComplete="current-password" value={password} error={fields.password} onChange={(e) => setPassword(e.target.value)} />
          <Link href="/mot-de-passe-oublie" className={`${linkCls} w-fit`}>{t("Mot de passe oublié ?", "Forgot password?")}</Link>
        </>
      ) : (
        <>
          <Field label={t("Numéro de téléphone", "Phone number")} type="tel" autoComplete="tel" placeholder="6 70 00 00 00" value={phone} error={fields.phone} disabled={!!sent} onChange={(e) => setPhone(e.target.value)} />
          {sent && <><Notice>{sent}</Notice><Field label={t("Code à 6 chiffres", "6-digit code")} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} error={fields.code} onChange={(e) => setCode(e.target.value)} /></>}
        </>
      )}
      <FormError error={error} />
      <Button busy={busy}>{mode === "phone" && !sent ? t("Recevoir un code", "Get a code") : t("Se connecter", "Log in")}</Button>
      {sms && <Button type="button" variant="ghost" onClick={() => { setMode(mode === "email" ? "phone" : "email"); setSent(""); setError(null); }}>{mode === "email" ? t("Utiliser mon téléphone", "Use my phone") : t("Utiliser mon email", "Use my email")}</Button>}
      <p className="text-center text-soft">{t("Nouveau sur TrustDeal ?", "New to TrustDeal?")} <Link className={linkCls} href={`/inscription?next=${encodeURIComponent(next)}`}>{t("Créer un compte", "Create an account")}</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const { t } = useI18n();
  const { busy, error, fields, run } = useSubmit();
  const [email, setEmail] = useState(""), [done, setDone] = useState("");
  if (done) return <Notice tone="green" title={t("Regarde tes emails", "Check your email")}>{done}</Notice>;
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => setDone((await call<{ message: string }>("/auth/forgot-password", { body: { email } })).message)); }}>
      <Field label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} error={fields.email} onChange={(e) => setEmail(e.target.value)} />
      <FormError error={error} />
      <Button busy={busy}>{t("Recevoir le lien", "Get the link")}</Button>
    </form>
  );
}
export function ResetForm({ token }: { token: string }) {
  const { t } = useI18n();
  const { busy, error, fields, run } = useSubmit();
  const [password, setPassword] = useState(""), [done, setDone] = useState(false);
  if (done) return <div className="grid gap-4"><Notice tone="green" title={t("Mot de passe changé", "Password changed")}>{t("Tous tes appareils ont été déconnectés.", "All your devices were logged out.")}</Notice><ButtonLink href="/connexion">{t("Se connecter", "Log in")}</ButtonLink></div>;
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/auth/reset-password", { body: { token, password } }); setDone(true); }); }}>
      <Field label={t("Nouveau mot de passe", "New password")} type="password" autoComplete="new-password" hint={t("10 caractères minimum, avec un chiffre ou un symbole.", "At least 10 characters, with a digit or symbol.")} value={password} error={fields.password} onChange={(e) => setPassword(e.target.value)} />
      <FormError error={error} />
      <Button busy={busy}>{t("Changer le mot de passe", "Change password")}</Button>
    </form>
  );
}
export function VerifyEmail({ token }: { token: string }) {
  const { t } = useI18n();
  const { error, run } = useSubmit();
  const [done, setDone] = useState(false);
  const once = useRef(false);
  useEffect(() => { if (!once.current) { once.current = true; void run(async (call) => { await call("/auth/verify-email", { body: { token } }); setDone(true); }); } }, [run, token]);
  if (error) return <div className="grid gap-4"><FormError error={error} /><ButtonLink href="/profil" variant="ghost">{t("Demander un nouveau lien", "Request a new link")}</ButtonLink></div>;
  if (!done) return <p role="status" className="text-soft">{t("Vérification en cours…", "Checking…")}</p>;
  return <div className="grid gap-4"><Notice tone="green" title={t("Adresse confirmée", "Address confirmed")}>{t("Tu peux maintenant acheter et vendre.", "You can now buy and sell.")}</Notice><ButtonLink href="/accueil">{t("Aller à l'accueil", "Go to home")}</ButtonLink></div>;
}
