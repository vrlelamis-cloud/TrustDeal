"use client";
import { Lock, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSubmit } from "./api-client";
import { AuthFrame } from "./auth-frame";
import { Check, CodeField, Field, FormError, Switch, Tick } from "./form";
import { useI18n } from "./i18n-provider";
import { Button, ButtonLink, Notice } from "./ui";

const linkCls = "font-semibold underline decoration-2 underline-offset-4";
/** Laisse voir le sceau se refermer, puis charge la page entière avec la nouvelle session. */
const go = (to: string) => { try { localStorage.setItem("td_onboarded", "1"); } catch { /* stockage bloqué */ } setTimeout(() => window.location.assign(to), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450); };

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s.trim());
const TYPOS: Record<string, string> = { "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.cm": "gmail.com", "gamil.com": "gmail.com", "gmail.con": "gmail.com", "yaho.fr": "yahoo.fr", "yahou.fr": "yahoo.fr", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "hotmail.con": "hotmail.com", "outlok.com": "outlook.com" };

function EmailField({ value, error, onChange }: { value: string; error?: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  const [name, domain = ""] = value.trim().split("@");
  const fixed = TYPOS[domain.toLowerCase()];
  const [left, setLeft] = useState(false);
  const bad = left && value.trim() && !isEmail(value) ? t("Il manque quelque chose, par exemple nom@gmail.com", "Something is missing, e.g. name@gmail.com") : undefined;
  return (
    <div>
      <Field label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} icon={<Mail />} valid={isEmail(value) && !fixed} value={value} error={error ?? bad} onBlur={() => setLeft(true)} onChange={(e) => { setLeft(false); onChange(e.target.value); }} />
      {fixed && <button type="button" onClick={() => onChange(`${name}@${fixed}`)} className="enter min-h-11 text-left">{t("Tu voulais dire", "Did you mean")} <b className="underline">{name}@{fixed}</b> ?</button>}
    </div>
  );
}

/** Mêmes règles que le serveur, qui reste seul juge. */
const rules = (p: string) => ({ long: p.length >= 10, mix: /\p{L}/u.test(p) && /[^\p{L}]/u.test(p), varied: new Set(p).size >= 5 });
const strong = (p: string) => Object.values(rules(p)).every(Boolean);
function NewPassword({ label, value, error, onChange }: { label: string; value: string; error?: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  const r = rules(value);
  const list: [boolean, string][] = [[r.long, t("10 caractères minimum", "At least 10 characters")], [r.mix, t("Des lettres et un chiffre ou un symbole", "Letters and a digit or symbol")], [r.varied, t("5 caractères différents", "5 different characters")]];
  const n = list.filter(([ok]) => ok).length;
  return (
    <div>
      <Field label={label} type="password" autoComplete="new-password" icon={<Lock />} value={value} error={error} onChange={(e) => onChange(e.target.value)} />
      <div className="mt-2.5 grid grid-cols-3 gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => <span key={i} className="h-1.5 overflow-hidden rounded-full bg-line"><span className={`block h-full origin-left rounded-full transition-transform duration-300 ease-settle ${n === 3 ? "bg-safe" : "bg-primary"} ${i < n && value ? "" : "scale-x-0"}`} /></span>)}
      </div>
      <ul className="mt-2 grid gap-0.5 text-[0.95rem]">
        {list.map(([ok, text]) => {
          const on = ok && !!value;
          return <li key={text} className={`flex items-center gap-2 transition-colors ${on ? "text-safe-ink" : "text-soft"}`}><span className="grid size-5 place-items-center">{on ? <Tick /> : <span className="size-1.5 rounded-full bg-current" />}</span>{text}{on && <span className="sr-only">: {t("respecté", "met")}</span>}</li>;
        })}
      </ul>
    </div>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const { t } = useI18n();
  const { busy, error, fields, run, touch, setError } = useSubmit();
  const [v, set] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [ok, setOk] = useState(false), [done, setDone] = useState(false);
  const up = (k: keyof typeof v) => (x: string) => { set({ ...v, [k]: x }); if (error && !Object.keys(error.fields).length) setError(null); touch(k); };
  const f = (k: "firstName" | "lastName") => ({ value: v[k], error: fields[k], onChange: (e: { target: { value: string } }) => up(k)(e.target.value) });
  const who = v.firstName.trim().length > 1 && v.lastName.trim().length > 1 && isEmail(v.email), safe = strong(v.password);
  const submit = (e: FormEvent) => { e.preventDefault(); void run(async (call) => { await call("/auth/register", { body: { ...v, acceptTerms: ok } }); setDone(true); go(next); }); };
  const caption = done ? `${t("Bienvenue", "Welcome")} ${v.firstName.trim()}` : busy ? t("Création du compte…", "Creating your account…") : error ? t("Il manque quelque chose", "Something is missing")
    : who && safe ? (ok ? t("Tout est prêt", "All set") : t("Plus que les conditions", "Just the terms left")) : who ? t("Maintenant, ton mot de passe", "Now, your password") : t("Acheter et vendre, un seul compte", "Buy and sell with one account");
  return (
    <AuthFrame title={t("Crée ton compte", "Create your account")} sub={t("Le même compte sert à acheter et à vendre.", "One account to buy and sell.")} scene={{ seed: v.email.trim() || v.firstName, left: who || done, right: safe || done, coin: (who && safe && ok) || done, state: done ? "ok" : busy ? "busy" : error ? "error" : "idle", caption }}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-x-3 gap-y-4">
          <Field label={t("Prénom", "First name")} autoComplete="given-name" {...f("firstName")} />
          <Field label={t("Nom", "Last name")} autoComplete="family-name" {...f("lastName")} />
        </div>
        <EmailField value={v.email} error={fields.email} onChange={up("email")} />
        <NewPassword label={t("Mot de passe", "Password")} value={v.password} error={fields.password} onChange={up("password")} />
        <Check checked={ok} onChange={(x) => { setOk(x); touch("acceptTerms"); }} error={fields.acceptTerms}>
          {t("J'accepte les", "I accept the")} <Link href="/conditions" className={linkCls}>{t("conditions", "terms")}</Link> {t("et la", "and the")} <Link href="/confidentialite" className={linkCls}>{t("politique de confidentialité", "privacy policy")}</Link>.
        </Check>
        <FormError error={error} />
        <Button busy={busy || done}>{t("Créer mon compte", "Create my account")}</Button>
        <p className="text-center text-soft">{t("Déjà inscrit ?", "Already registered?")} <Link className={linkCls} href={`/connexion?next=${encodeURIComponent(next)}`}>{t("Se connecter", "Log in")}</Link></p>
      </form>
    </AuthFrame>
  );
}

export function LoginForm({ next, sms, demo }: { next: string; sms: boolean; demo: boolean }) {
  const { t } = useI18n();
  const { busy, error, fields, run, setError } = useSubmit();
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [phone, setPhone] = useState(""), [code, setCode] = useState(""), [sent, setSent] = useState("");
  const [remember, setRemember] = useState(true), [done, setDone] = useState(false), [wait, setWait] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const edit = (fn: (v: string) => void) => (v: string) => { fn(v); setError(null); };
  useEffect(() => { if (!wait) return; const id = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(id); }, [wait]);
  // Le sixième chiffre envoie le code, sans bouton à chercher
  useEffect(() => { if (code.length === 6) form.current?.requestSubmit(); }, [code]);
  const enter = () => { setDone(true); go(next); };
  const ask = () => run(async (call) => { setSent((await call<{ message: string }>("/auth/otp/request", { body: { phone } })).message); setWait(45); });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "phone" && !sent) return void ask();
    void run(async (call) => {
      if (mode === "email") await call("/auth/login", { body: { email, password, remember } });
      else await call("/auth/otp/verify", { body: { phone, code, remember } });
      enter();
    });
  };
  const byMail = mode === "email";
  const left = byMail ? isEmail(email) : phone.replace(/\D/g, "").replace(/^(00)?237/, "").length === 9, right = byMail ? password.length > 0 : code.length === 6;
  const caption = done ? t("Bon retour", "Welcome back") : busy ? t("Vérification…", "Checking…") : error ? t("Ça ne correspond pas", "That does not match")
    : left && right ? t("Tout est prêt", "All set") : left ? (byMail ? t("Plus que ton mot de passe", "Just your password left") : t("Plus que le code", "Just the code left")) : t("Les deux moitiés d'une vente", "The two halves of a deal");
  const tabs: { k: typeof mode; label: string; Icon: typeof Mail }[] = [{ k: "email", label: "Email", Icon: Mail }, { k: "phone", label: t("Téléphone", "Phone"), Icon: Phone }];
  return (
    <AuthFrame title={t("Connecte-toi", "Log in")} scene={{ seed: byMail ? email.trim() : phone, left: left || done, right: right || done, state: done ? "ok" : busy ? "busy" : error ? "error" : "idle", caption }}>
      <form ref={form} onSubmit={submit} noValidate className="grid gap-4">
        {sms && (
          <div role="group" aria-label={t("Moyen de connexion", "How to log in")} className="relative grid grid-cols-2 rounded-full border border-field p-1">
            <span className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-ink transition-transform duration-300 ease-settle ${byMail ? "" : "translate-x-full"}`} aria-hidden />
            {tabs.map(({ k, label, Icon }) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setSent(""); setCode(""); setError(null); }} className={`relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold transition-colors ${mode === k ? "text-page" : "text-soft"}`}><Icon className="size-5" aria-hidden />{label}</button>)}
          </div>
        )}
        <div key={mode + !!sent} className="enter grid gap-4">
          {byMail ? (
            <>
              <EmailField value={email} error={fields.email} onChange={edit(setEmail)} />
              <Field label={t("Mot de passe", "Password")} type="password" autoComplete="current-password" icon={<Lock />} value={password} error={fields.password} onChange={(e) => edit(setPassword)(e.target.value)} />
              <Link href="/mot-de-passe-oublie" className={`${linkCls} -my-2 inline-flex min-h-11 w-fit items-center`}>{t("Mot de passe oublié ?", "Forgot password?")}</Link>
            </>
          ) : !sent ? (
            <Field label={t("Numéro de téléphone", "Phone number")} type="tel" autoComplete="tel" placeholder="6 70 00 00 00" icon={<Phone />} valid={left} hint={t("Le numéro doit déjà être confirmé dans ton profil.", "The number must already be confirmed in your profile.")} value={phone} error={fields.phone} onChange={(e) => edit(setPhone)(e.target.value)} />
          ) : (
            <>
              <Notice>{sent}{demo && <> {t("En démo, aucun SMS ne part : le code s'affiche dans Profil, sur un appareil déjà connecté.", "In demo mode no SMS is sent: the code shows under Profile, on a device already logged in.")}</>}</Notice>
              <CodeField label={t("Code à 6 chiffres", "6-digit code")} value={code} error={fields.code} onChange={edit(setCode)} />
              <div className="flex flex-wrap items-center justify-between gap-x-4">
                <button type="button" disabled={!!wait || busy} onClick={() => { setCode(""); void ask(); }} className={`min-h-11 tabular-nums ${wait ? "text-soft" : linkCls}`}>{wait ? `${t("Renvoyer dans", "Resend in")} ${wait} s` : t("Renvoyer le code", "Resend the code")}</button>
                <button type="button" onClick={() => { setSent(""); setCode(""); setError(null); }} className={`${linkCls} min-h-11`}>{t("Changer de numéro", "Change number")}</button>
              </div>
            </>
          )}
        </div>
        {(byMail || sent) && <Switch checked={remember} onChange={setRemember} label={t("Rester connecté", "Stay logged in")} detail={remember ? t("Pendant 14 jours sur cet appareil.", "For 14 days on this device.") : t("Appareil partagé : déconnexion après 12 heures au plus.", "Shared device: logged out after 12 hours at most.")} />}
        <FormError error={error} />
        <Button busy={busy || done}>{!byMail && !sent ? t("Recevoir un code", "Get a code") : t("Se connecter", "Log in")}</Button>
        <p className="text-center text-soft">{t("Nouveau sur TrustDeal ?", "New to TrustDeal?")} <Link className={linkCls} href={`/inscription?next=${encodeURIComponent(next)}`}>{t("Créer un compte", "Create an account")}</Link></p>
      </form>
    </AuthFrame>
  );
}

export function ForgotForm() {
  const { t } = useI18n();
  const { busy, error, fields, run, setError } = useSubmit();
  const [email, setEmail] = useState(""), [done, setDone] = useState("");
  const ok = isEmail(email);
  return (
    <AuthFrame title={t("Mot de passe oublié", "Forgot password")} sub={done ? undefined : t("Entre ton email. Nous t'envoyons un lien valable 15 minutes.", "Enter your email. We will send a link valid for 15 minutes.")}
      scene={{ seed: email.trim(), left: ok || !!done, right: !!done, state: done ? "ok" : busy ? "busy" : error ? "error" : "idle", caption: done ? t("Demande envoyée", "Request sent") : t("On retrouve l'autre moitié", "Let's find the other half") }}>
      {done ? <div className="grid gap-4"><Notice tone="green" title={t("Regarde tes emails", "Check your email")}>{done}</Notice><ButtonLink href="/connexion">{t("Retour à la connexion", "Back to log in")}</ButtonLink></div> : (
        <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => setDone((await call<{ message: string }>("/auth/forgot-password", { body: { email } })).message)); }}>
          <EmailField value={email} error={fields.email} onChange={(x) => { setEmail(x); setError(null); }} />
          <FormError error={error} />
          <Button busy={busy}>{t("Recevoir le lien", "Get the link")}</Button>
          <ButtonLink variant="ghost" href="/connexion">{t("Retour à la connexion", "Back to log in")}</ButtonLink>
        </form>
      )}
    </AuthFrame>
  );
}
export function BadLink({ title, action }: { title: string; action?: ReactNode }) {
  const { t } = useI18n();
  return <AuthFrame title={title} scene={{ state: "error", caption: t("Il manque une moitié", "One half is missing") }}><div className="grid gap-4"><Notice tone="red">{t("Ce lien est incomplet.", "This link is incomplete.")}</Notice>{action}</div></AuthFrame>;
}
export function ResetForm({ token }: { token: string }) {
  const { t } = useI18n();
  const { busy, error, fields, run, setError } = useSubmit();
  const [password, setPassword] = useState(""), [done, setDone] = useState(false);
  return (
    <AuthFrame title={done ? t("Mot de passe changé", "Password changed") : t("Nouveau mot de passe", "New password")} scene={{ left: true, right: strong(password) || done, state: done ? "ok" : busy ? "busy" : error ? "error" : "idle", caption: done ? t("Compte protégé", "Account protected") : t("Choisis la nouvelle moitié", "Choose the new half") }}>
      {done ? <div className="grid gap-4"><Notice tone="green">{t("Tous tes appareils ont été déconnectés.", "All your devices were logged out.")}</Notice><ButtonLink href="/connexion">{t("Se connecter", "Log in")}</ButtonLink></div> : (
        <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/auth/reset-password", { body: { token, password } }); setDone(true); }); }}>
          <NewPassword label={t("Nouveau mot de passe", "New password")} value={password} error={fields.password} onChange={(x) => { setPassword(x); setError(null); }} />
          <FormError error={error} />
          <Button busy={busy}>{t("Changer le mot de passe", "Change password")}</Button>
        </form>
      )}
    </AuthFrame>
  );
}
export function VerifyEmail({ token }: { token: string }) {
  const { t } = useI18n();
  const { error, run } = useSubmit();
  const [done, setDone] = useState(false);
  const once = useRef(false);
  useEffect(() => { if (!once.current) { once.current = true; void run(async (call) => { await call("/auth/verify-email", { body: { token } }); setDone(true); }); } }, [run, token]);
  return (
    <AuthFrame title={t("Vérification de ton email", "Email verification")} scene={{ left: true, right: done, state: done ? "ok" : error ? "error" : "busy", caption: done ? t("Les deux moitiés sont réunies", "Both halves are together") : error ? t("Ce lien ne marche plus", "This link no longer works") : t("Vérification…", "Checking…") }}>
      {error ? <div className="grid gap-4"><FormError error={error} /><ButtonLink href="/profil" variant="ghost">{t("Demander un nouveau lien", "Request a new link")}</ButtonLink></div>
        : !done ? <p role="status" className="text-soft">{t("Vérification en cours…", "Checking…")}</p>
          : <div className="grid gap-4"><Notice tone="green" title={t("Adresse confirmée", "Address confirmed")}>{t("Tu peux maintenant acheter et vendre.", "You can now buy and sell.")}</Notice><ButtonLink href="/accueil">{t("Aller à l'accueil", "Go to home")}</ButtonLink></div>}
    </AuthFrame>
  );
}
