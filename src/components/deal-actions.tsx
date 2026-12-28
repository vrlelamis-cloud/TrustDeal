"use client";
import { Check as CheckIcon, Copy, MessageCircle, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { DeliveryMethod, DirectMethod, DisputeReason, FeePayer, PaymentMethod, PayTiming, ProductCategory } from "@/generated/prisma/enums";
import { digits, formatXaf, spaced } from "@/lib/format";
import { CATEGORY, DELIVERY, METHOD, pick, REASON } from "@/lib/labels";
import { computeBreakdown, MIN_PRICE_XAF } from "@/lib/money";
import { amountWords } from "@/lib/words";
import { ApiError, useSubmit } from "./api-client";
import { Breakdown } from "./deal";
import { MethodFields } from "./direct";
import { Area, Check, Choices, Field, FormError, PhotoPicker, Select } from "./form";
import { useI18n } from "./i18n-provider";
import { JoinHalves } from "./join-halves";
import { Button, buttonClass, Card, Notice } from "./ui";

const entries = <K extends string>(l: Record<K, readonly [string, string]>, lang: "fr" | "en") => (Object.keys(l) as K[]).map((k) => [k, pick(l[k], lang)] as [K, string]);
const BLANK = { name: "", description: "", category: "" as ProductCategory | "", price: "", delivery: "", photoIds: [] as string[], deliveryCity: "", deliveryMethod: "" as DeliveryMethod | "", receiptConditions: "", invitedEmail: "", payTiming: "ON_DELIVERY" as PayTiming, payTo: "" };
/** Champs du serveur visibles à chaque étape : une erreur ramène au bon écran. */
const STEP_FIELDS = [["name", "description", "category", "photoIds"], ["priceXaf", "deliveryFeeXaf", "feePayer", "payTiming", "payTo"], ["sellerCity", "deliveryCity", "deliveryMethod", "receiptConditions", "invitedEmail"]];
const DRAFT = "td_draft";

export function CreateDeal({ commissionBps, defaultFeePayer, city, direct }: { direct: boolean; commissionBps: number; defaultFeePayer: FeePayer; city: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run, touch } = useSubmit();
  const [step, setStep] = useState(0), [local, setLocal] = useState<Record<string, string>>({}), [restored, setRestored] = useState<"" | "draft" | "price">("");
  const [v, set] = useState({ ...BLANK, feePayer: defaultFeePayer, sellerCity: city });
  const top = useRef<HTMLDivElement>(null);
  // Brouillon gardé sur l'appareil : une coupure ou un retour arrière ne fait rien perdre
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem(DRAFT) ?? "null"); if (d?.name || d?.price) { set((o) => ({ ...o, ...d })); setRestored(d.name ? "draft" : "price"); } } catch { /* stockage bloqué */ } }, []);
  useEffect(() => { try { if (v.name) localStorage.setItem(DRAFT, JSON.stringify(v)); } catch { /* stockage bloqué */ } }, [v]);
  const reset = () => { try { localStorage.removeItem(DRAFT); } catch { /* stockage bloqué */ } set({ ...BLANK, feePayer: defaultFeePayer, sellerCity: city }); setRestored(""); go(0); };
  const go = (n: number) => { setStep(n); setLocal({}); top.current?.scrollIntoView({ block: "start" }); };
  useEffect(() => { const k = Object.keys(error?.fields ?? {}); if (k.length) { const n = STEP_FIELDS.findIndex((f) => k.some((x) => f.includes(x))); if (n >= 0) setStep(n); } }, [error]);

  const wrong = { ...local, ...fields };
  const up = (p: Partial<typeof v>) => {
    set((o) => ({ ...o, ...p }));
    const keys = Object.keys(p).map((k) => (k === "price" ? "priceXaf" : k === "delivery" ? "deliveryFeeXaf" : k));
    touch(...keys); setLocal((l) => Object.fromEntries(Object.entries(l).filter(([k]) => !keys.includes(k))));
  };
  const txt = (k: "name" | "description" | "sellerCity" | "deliveryCity" | "receiptConditions" | "invitedEmail" | "payTo") => ({ value: v[k], error: wrong[k], onChange: (e: { target: { value: string } }) => up({ [k]: e.target.value }) });
  let quote = null;
  try { quote = computeBreakdown({ priceXaf: Number(v.price), deliveryFeeXaf: Number(v.delivery || 0), commissionBps, feePayer: v.feePayer }); } catch { /* prix pas encore valide */ }

  /** Contrôle rapide pour avancer. Le serveur revérifie tout à la fin. */
  const missing = () => {
    const m: Record<string, string> = {};
    const min = (k: "name" | "description" | "sellerCity" | "deliveryCity" | "receiptConditions", n: number) => { if (v[k].trim().length < n) m[k] = t(`Écris au moins ${n} caractères`, `Write at least ${n} characters`); };
    if (step === 0) { min("name", 3); min("description", 10); if (!v.category) m.category = t("Choisis une catégorie", "Choose a category"); }
    if (step === 1 && !quote) m.priceXaf = t("Entre un prix valide, à partir de", "Enter a valid price, from") + ` ${formatXaf(MIN_PRICE_XAF, lang)}`;
    if (step === 1 && direct && v.payTiming === "BEFORE_SHIPPING" && v.payTo.trim().length < 6) m.payTo = t("Écris le numéro et le nom du compte", "Write the number and account name");
    return m;
  };
  const steps = [t("Le produit", "The item"), t("Le prix", "The price"), t("La livraison", "Delivery")];
  return (
    <div ref={top} className="scroll-mt-4">
      <ol className="mb-5 grid grid-cols-3 gap-2">
        {steps.map((label, k) => (
          <li key={label}><button type="button" disabled={k > step} onClick={() => go(k)} aria-current={k === step ? "step" : undefined} className={`grid min-h-12 w-full content-center gap-1.5 text-left text-[0.95rem] font-semibold ${k <= step ? "text-ink" : "text-soft"}`}>
            <span className="h-1.5 overflow-hidden rounded-full bg-line"><span className={`block h-full origin-left rounded-full bg-ink transition-transform duration-300 ease-settle ${k <= step ? "" : "scale-x-0"}`} /></span>{label}
          </button></li>
        ))}
      </ol>
      {restored === "price" && step === 0 && v.price && <div className="mb-4"><Notice title={`${t("Ton prix est gardé :", "Your price is kept:")} ${formatXaf(Number(v.price), lang)}`}>{t("Tu pourras le changer à l'étape suivante.", "You can change it in the next step.")}</Notice></div>}
      {restored === "draft" && step === 0 && <div className="mb-4"><Notice title={t("Ton brouillon est là", "Your draft is here")}><button type="button" onClick={reset} className="min-h-11 font-semibold underline underline-offset-4">{t("Recommencer à zéro", "Start over")}</button></Notice></div>}
      <form noValidate className="grid gap-5" onSubmit={(e) => {
        e.preventDefault();
        const m = missing();
        if (Object.keys(m).length) { setLocal(m); return; }
        if (step < 2) return go(step + 1);
        void run(async (call) => {
          const r = await call<{ id: string }>("/transactions", { body: {
            name: v.name, description: v.description, category: v.category || undefined, priceXaf: v.price ? Number(v.price) : undefined, deliveryFeeXaf: Number(v.delivery || 0), feePayer: v.feePayer,
            photoIds: v.photoIds, sellerCity: v.sellerCity, deliveryCity: v.deliveryCity, deliveryMethod: v.deliveryMethod || undefined, receiptConditions: v.receiptConditions, invitedEmail: v.invitedEmail.trim() || undefined,
            ...(direct ? { payTiming: v.payTiming, payTo: v.payTo } : {}),
          } });
          try { localStorage.removeItem(DRAFT); } catch { /* stockage bloqué */ }
          router.push(`/transactions/${r.id}?nouveau=1`); router.refresh();
        });
      }}>
        <div key={step} className="enter grid gap-5">
          <h2 className="text-xl">{steps[step]}</h2>
          {step === 0 && <>
            <PhotoPicker label="Photos" purpose="PRODUCT_PHOTO" ids={v.photoIds} onChange={(photoIds) => up({ photoIds })} hint={t("Jusqu'à 5 photos réelles du produit.", "Up to 5 real photos of the item.")} />
            <Field label={t("Nom du produit", "Item name")} placeholder={t("Ex. iPhone 12, 128 Go, noir", "E.g. iPhone 12, 128 GB, black")} maxLength={100} {...txt("name")} />
            <Select label={t("Catégorie", "Category")} value={v.category} error={wrong.category} options={entries(CATEGORY, lang)} onChange={(e) => up({ category: e.target.value as ProductCategory })} />
            <Area label="Description" maxLength={2000} hint={t("Dis l'état réel, les défauts et ce qui est inclus.", "State the real condition, any defects and what is included.")} {...txt("description")} />
          </>}
          {step === 1 && <>
            <Field label={t("Prix du produit", "Item price")} inputMode="numeric" suffix="FCFA" value={spaced(v.price)} error={wrong.priceXaf} hint={quote ? amountWords(Number(v.price), lang) : undefined} onChange={(e) => up({ price: digits(e.target.value) })} />
            <Field label={t("Frais de livraison (facultatif)", "Delivery fee (optional)")} inputMode="numeric" suffix="FCFA" value={spaced(v.delivery)} error={wrong.deliveryFeeXaf} onChange={(e) => up({ delivery: digits(e.target.value) })} />
            {direct && <>
              <Choices<PayTiming> legend={t("Quand l'acheteur te paie-t-il ?", "When does the buyer pay you?")} value={v.payTiming} onChange={(payTiming) => up({ payTiming })} error={wrong.payTiming}
                options={[{ value: "ON_DELIVERY", label: t("À la remise, après vérification", "On handover, after checking"), detail: t("Conseillé : rassure l'acheteur", "Recommended: reassures the buyer") }, { value: "BEFORE_SHIPPING", label: t("Avant l'envoi", "Before shipping"), detail: t("L'acheteur prend le risque : il verra un avertissement", "The buyer takes the risk: they will see a warning") }]} />
              <Field label={v.payTiming === "ON_DELIVERY" ? t("Où te payer (facultatif)", "Where to pay you (optional)") : t("Où te payer", "Where to pay you")} maxLength={160} placeholder={t("Ex. Orange Money 6 90 00 00 00, au nom de Awa N.", "E.g. Orange Money 6 90 00 00 00, name Awa N.")} hint={t("Seul l'acheteur qui accepte la vente le verra. N'écris jamais ton code secret.", "Only the buyer who accepts will see it. Never write your secret code.")} {...txt("payTo")} />
            </>}
            {!direct && <Choices<FeePayer> legend={t("Qui paie la commission ?", "Who pays the fee?")} value={v.feePayer} onChange={(feePayer) => up({ feePayer })} error={wrong.feePayer}
              options={[{ value: "BUYER", label: t("L'acheteur", "The buyer") }, { value: "SELLER", label: t("Moi, le vendeur", "Me, the seller") }, { value: "SPLIT", label: t("Moitié-moitié", "Half each") }]} />}
            {quote && <div className="enter rounded-sheet bg-sunken px-4 py-1"><Breakdown a={{ ...quote, feePayer: v.feePayer }} lang={lang} t={t} view="ALL" /></div>}
          </>}
          {step === 2 && <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("Ta ville", "Your city")} placeholder="Yaoundé" {...txt("sellerCity")} />
              <Field label={t("Ville de livraison", "Delivery city")} placeholder="Douala" {...txt("deliveryCity")} />
            </div>
            <Select label={t("Mode de livraison", "Delivery method")} value={v.deliveryMethod} error={wrong.deliveryMethod} options={entries(DELIVERY, lang)} onChange={(e) => up({ deliveryMethod: e.target.value as DeliveryMethod })} />
            <Area label={t("Conditions de réception", "Conditions on delivery")} hint={t("Ce que l'acheteur doit vérifier avant de confirmer.", "What the buyer must check before confirming.")} placeholder={t("Ex. vérifier que l'écran s'allume et que le chargeur est présent.", "E.g. check the screen turns on and the charger is included.")} maxLength={1000} {...txt("receiptConditions")} />
            <Field label={t("Email de l'acheteur (facultatif)", "Buyer's email (optional)")} type="email" autoCapitalize="none" hint={t("Sinon, tu partageras le lien toi-même.", "Otherwise, you will share the link yourself.")} {...txt("invitedEmail")} />
          </>}
        </div>
        <FormError error={error ?? (Object.keys(local).length ? new ApiError(t("Vérifie les champs signalés.", "Check the highlighted fields."), "LOCAL", local) : null)} />
        <Button busy={busy}>{step < 2 ? t("Continuer", "Continue") : t("Créer la transaction", "Create the deal")}</Button>
        {step > 0 && <button type="button" onClick={() => go(step - 1)} className="min-h-11 font-semibold underline underline-offset-4">{t("Revenir en arrière", "Go back")}</button>}
      </form>
    </div>
  );
}

export function ShareLink({ direct, id, url, status, product, price, expires }: { direct: boolean; id: string; url: string; status: "ACTIVE" | "ACCEPTED" | "REVOKED" | "EXPIRED"; product: string; price: string; expires: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [copied, setCopied] = useState(false);
  const text = `${t("Voici ma vente sur TrustDeal", "Here is my deal on TrustDeal")} : ${product}, ${price}. ${t("Regarde le produit et les conditions ici", "See the item and terms here")} : ${url}`;
  const renew = () => run(async (call) => { await call(`/transactions/${id}/invitation`, { body: {} }); router.refresh(); });
  if (status !== "ACTIVE")
    return <section className="grid gap-3 rounded-sheet bg-primary-soft p-4 sm:p-5"><h2 className="text-xl">{t("Envoie le lien à ton acheteur", "Send the link to your buyer")}</h2><Notice tone="amber">{status === "EXPIRED" ? t("Le lien a expiré.", "The link has expired.") : t("Le lien est désactivé.", "The link is disabled.")}</Notice><FormError error={error} /><Button busy={busy} onClick={renew}>{t("Créer un nouveau lien", "Create a new link")}</Button></section>;
  return (
    <section className="grid gap-3 rounded-sheet bg-primary-soft p-4 sm:p-5">
      <div><h2 className="text-xl">{t("Envoie le lien à ton acheteur", "Send the link to your buyer")}</h2><p className="mt-1">{direct ? t("Il lit les conditions, puis il accepte.", "They read the terms, then accept.") : t("Il accepte les conditions, puis il paie.", "They accept the terms, then they pay.")}</p></div>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={buttonClass("safe")}><MessageCircle className="size-5" aria-hidden />{t("Partager sur WhatsApp", "Share on WhatsApp")}</a>
      <Button variant="ghost" className="border-primary-strong" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt(t("Copie ce lien", "Copy this link"), url); } }}>
        {copied ? <CheckIcon className="pop size-5" /> : <Copy className="size-5" />}{copied ? t("Lien copié", "Link copied") : t("Copier le lien", "Copy link")}
      </Button>
      <div className="rounded-sheet bg-surface px-3.5 py-3 text-[0.95rem] text-soft"><p className="break-all">{url}</p><p className="mt-1 font-semibold">{t("Valable jusqu'au", "Valid until")} {expires}</p></div>
      <FormError error={error} />
      <details><summary className="flex min-h-11 items-center font-semibold text-primary-strong">{t("Plus d'options", "More options")}</summary><div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
        <Button variant="ghost" busy={busy} onClick={renew}>{t("Changer le lien", "Replace link")}</Button>
        <Button variant="ghost" busy={busy} onClick={() => run(async (call) => { await call(`/transactions/${id}/invitation`, { method: "DELETE" }); router.refresh(); })}>{t("Désactiver", "Disable")}</Button>
      </div></details>
    </section>
  );
}

export function AcceptInvitation({ token }: { token: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { const r = await call<{ id: string }>(`/invitations/${token}/accept`, { body: { acceptTerms: ok } }); router.push(`/transactions/${r.id}/payer`); }); }}>
      <Check checked={ok} onChange={setOk} error={fields.acceptTerms}>{t("J'ai lu la description, le montant total et les conditions de réception. Je les accepte.", "I have read the description, the total amount and the conditions on delivery. I accept them.")}</Check>
      <FormError error={error} />
      <Button busy={busy}>{t("Accepter et continuer", "Accept and continue")}</Button>
      <p className="text-center text-soft">{t("Tu ne paies pas encore.", "You are not paying yet.")}</p>
    </form>
  );
}

export function PayForm({ id, amount, demo }: { id: string; amount: number; demo: boolean }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [phone, setPhone] = useState(demo ? "6 70 00 00 00" : "");
  const key = useRef("");
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => {
      e.preventDefault();
      key.current ||= crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`; // même clé si on réessaie après une coupure
      void run(async (call) => { const p = await call<{ id: string }>(`/transactions/${id}/pay`, { body: { method: method || undefined, phone }, headers: { "Idempotency-Key": key.current } }); router.push(`/transactions/${id}/paiement/${p.id}`); });
    }}>
      <Choices<PaymentMethod> legend={t("Moyen de paiement", "Payment method")} value={method} onChange={setMethod} error={fields.method}
        options={entries(METHOD, lang).map(([value, label]) => ({ value, label, detail: demo ? t("Simulation, sans lien avec l'opérateur", "Simulation, not connected to the operator") : undefined }))} />
      <Field label={t("Numéro qui paie", "Paying number")} type="tel" value={phone} error={fields.phone} onChange={(e) => setPhone(e.target.value)} hint={demo ? t("En démo, garde ce numéro fictif.", "In demo mode, keep this fake number.") : undefined} />
      <FormError error={error} />
      <div><Button busy={busy} className="w-full">{demo ? t("Payer en démo", "Pay (demo)") : t("Payer", "Pay")} {formatXaf(amount, lang)}</Button><p className="mt-2 text-center text-soft">{amountWords(amount, lang)}</p></div>
    </form>
  );
}

type Pay = { status: "CREATED" | "PROCESSING" | "CONFIRMED" | "FAILED" };
export function PaymentWatcher({ paymentId, simulate }: { paymentId: string; simulate: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  useEffect(() => {
    let tries = 0;
    const id = setInterval(async () => {
      if (document.hidden) return;
      if (++tries > 40) return clearInterval(id);
      try {
        const r = await fetch(`/api/v1/payments/${paymentId}`);
        if (r.ok && !["CREATED", "PROCESSING"].includes(((await r.json()) as Pay).status)) { clearInterval(id); router.refresh(); }
      } catch { /* réseau coupé : on réessaie au prochain tour */ }
    }, 4000);
    return () => clearInterval(id);
  }, [paymentId, router]);
  const choose = (outcome: "success" | "failure") => run(async (call) => { await call(`/sandbox/payments/${paymentId}`, { body: { outcome } }); router.refresh(); });
  if (!simulate) return null;
  return (
    <Card className="grid gap-3 border-2 border-dashed">
      <h2 className="text-xl">{t("Mode démo : choisis le résultat", "Demo mode: choose the result")}</h2>
      <p className="text-soft">{t("Dans la vraie vie, tu validerais sur ton téléphone. Ici, tu décides à la place de l'opérateur.", "In real life, you would approve on your phone. Here, you decide instead of the operator.")}</p>
      <FormError error={error} />
      <Button variant="safe" busy={busy} onClick={() => choose("success")}>{t("Simuler un paiement réussi", "Simulate a successful payment")}</Button>
      <Button variant="ghost" busy={busy} onClick={() => choose("failure")}>{t("Simuler un échec", "Simulate a failure")}</Button>
    </Card>
  );
}

export function ShipForm({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [v, set] = useState({ carrier: "", trackingNumber: "", note: "" });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/transactions/${id}/ship`, { body: v }); router.refresh(); }); }}>
      <Field label={t("Transporteur ou personne qui livre", "Carrier or person delivering")} value={v.carrier} error={fields.carrier} onChange={(e) => set({ ...v, carrier: e.target.value })} />
      <Field label={t("Numéro de suivi ou de reçu (facultatif)", "Tracking or receipt number (optional)")} value={v.trackingNumber} error={fields.trackingNumber} onChange={(e) => set({ ...v, trackingNumber: e.target.value })} />
      <Area label={t("Précision pour l'acheteur (facultatif)", "Note for the buyer (optional)")} rows={2} value={v.note} error={fields.note} onChange={(e) => set({ ...v, note: e.target.value })} />
      <FormError error={error} />
      <Button busy={busy}>{t("Déclarer l'expédition", "Declare shipment")}</Button>
    </form>
  );
}

export function ReceiveForm({ id, seed, timing = null }: { id: string; seed: string; timing?: PayTiming | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run, setError } = useSubmit();
  const [ok, setOk] = useState(false), [paid, setPaid] = useState(false), [method, setMethod] = useState<DirectMethod | "">(""), [reference, setReference] = useState("");
  const pays = timing === "ON_DELIVERY";
  const check = (v: boolean) => { setOk(v); setError(null); };
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => {
      await call(`/transactions/${id}/receive`, { body: { confirmConform: ok, ...(pays ? { method: method || undefined, reference } : {}) } });
      setPaid(true);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) await new Promise((r) => setTimeout(r, 900)); // le temps de voir la pièce partir
      router.push(`/transactions/${id}`); router.refresh();
    }); }}>
      <div><JoinHalves seed={seed} joined={ok} paid={paid} onJoin={() => check(true)} />
        <p className="text-center font-semibold text-balance" aria-hidden>{ok ? t("Le sceau est complet", "The seal is complete") : t("Rapproche les deux moitiés, ou coche la case", "Bring the two halves together, or tick the box")}</p></div>
      <Check checked={ok} onChange={check} error={fields.confirmConform}>{t("J'ai le produit en main, je l'ai vérifié et il est conforme.", "I have the item in hand, I checked it and it is as described.")}</Check>
      {pays && <MethodFields method={method} reference={reference} onMethod={setMethod} onReference={setReference} errors={fields} />}
      <Notice tone="amber" title={t("Cette action est définitive", "This cannot be undone")}>{pays ? t("Confirme seulement si tu as vraiment payé. Le vendeur vérifiera à son tour.", "Only confirm if you really paid. The seller will check in turn.") : timing ? t("La vente sera terminée. Si quelque chose ne va pas, signale-le avant de confirmer.", "The deal will be complete. If something is wrong, report it before confirming.") : t("Le vendeur sera payé et tu ne pourras plus ouvrir de litige.", "The seller will be paid and you will no longer be able to open a dispute.")}</Notice>
      <FormError error={error} />
      <Button busy={busy || paid}>{pays ? t("J'ai vérifié et payé", "I checked and paid") : t("Confirmer la réception", "Confirm delivery")}</Button>
    </form>
  );
}

export function CancelDeal({ id, refuse = false }: { id: string; refuse?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [open, setOpen] = useState(false), [reason, setReason] = useState("");
  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)}>{refuse ? t("Refuser le produit", "Refuse the item") : t("Annuler la transaction", "Cancel the deal")}</Button>;
  return (
    <Card>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/transactions/${id}/cancel`, { body: { reason } }); router.refresh(); }); }}>
        <Field label={refuse ? t("Pourquoi refuses-tu ?", "Why are you refusing?") : t("Pourquoi annules-tu ?", "Why are you cancelling?")} hint={t("L'autre personne sera prévenue. L'annulation est définitive.", "The other person will be told. Cancelling is final.")} value={reason} error={fields.reason} onChange={(e) => setReason(e.target.value)} />
        <FormError error={error} />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Retour", "Back")}</Button><Button variant="danger" busy={busy}>{t("Annuler la transaction", "Cancel the deal")}</Button></div>
      </form>
    </Card>
  );
}

export function DisputeForm({ id, shipped, direct = false }: { direct?: boolean; id: string; shipped: boolean }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [reason, setReason] = useState<DisputeReason | "">(""), [description, setDescription] = useState(""), [evidenceIds, setIds] = useState<string[]>([]);
  const options = entries(REASON, lang).filter(([k]) => shipped || !["NOT_AS_DESCRIBED", "DAMAGED"].includes(k)).map(([value, label]) => ({ value, label }));
  return (
    <form noValidate className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { const r = await call<{ id: string }>(`/transactions/${id}/disputes`, { body: { reason: reason || undefined, description, evidenceIds } }); router.push(`/litiges/${r.id}`); router.refresh(); }); }}>
      <Choices<DisputeReason> legend={t("Quel est le problème ?", "What is the problem?")} value={reason} onChange={setReason} options={options} error={fields.reason} />
      <Area label={t("Explique ce qui s'est passé", "Explain what happened")} hint={t("Dates, état du produit, échanges avec l'autre personne.", "Dates, item condition, exchanges with the other person.")} value={description} error={fields.description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} />
      <PhotoPicker label={t("Preuves en photo", "Photo evidence")} purpose="DISPUTE_EVIDENCE" ids={evidenceIds} onChange={setIds} hint={t("Produit, colis, reçu ou capture d'écran. L'autre partie les verra.", "Item, parcel, receipt or screenshot. The other party will see them.")} />
      <FormError error={error} />
      <Button variant="danger" busy={busy}>{direct ? t("Envoyer le signalement", "Send the report") : t("Ouvrir le litige", "Open the dispute")}</Button>
    </form>
  );
}
export function DisputeReply({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [body, setBody] = useState(""), [evidenceIds, setIds] = useState<string[]>([]);
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/disputes/${id}/messages`, { body: { body, evidenceIds } }); setBody(""); setIds([]); router.refresh(); }); }}>
      <Area label={t("Ajouter une réponse", "Add a reply")} rows={3} value={body} error={fields.body} onChange={(e) => setBody(e.target.value)} />
      <PhotoPicker label={t("Ajouter des preuves", "Add evidence")} purpose="DISPUTE_EVIDENCE" ids={evidenceIds} onChange={setIds} />
      <FormError error={error} />
      <Button busy={busy}>{t("Envoyer la réponse", "Send reply")}</Button>
    </form>
  );
}

export function ReviewForm({ id, seller }: { id: string; seller: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [rating, setRating] = useState(0), [comment, setComment] = useState("");
  return (
    <Card>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/transactions/${id}/review`, { body: { rating, comment } }); router.refresh(); }); }}>
        <h2 className="text-xl">{t("Comment ça s'est passé avec", "How did it go with")} {seller} ?</h2>
        <div role="radiogroup" aria-label={t("Note sur 5", "Rating out of 5")} className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}/5`} onClick={() => setRating(n)} className="grid size-12 place-items-center rounded-box text-primary"><Star key={`${n <= rating}`} className={`size-8 ${n <= rating ? "pop" : ""}`} style={{ animationDelay: `${n * 45}ms` }} fill={n <= rating ? "currentColor" : "none"} /></button>
          ))}
        </div>
        {fields.rating && <p role="alert" className="font-semibold text-alert-ink">{fields.rating}</p>}
        <Area label={t("Commentaire (facultatif)", "Comment (optional)")} rows={2} maxLength={500} value={comment} error={fields.comment} onChange={(e) => setComment(e.target.value)} />
        <FormError error={error} />
        <Button busy={busy}>{t("Envoyer mon avis", "Send my review")}</Button>
      </form>
    </Card>
  );
}
export function JoinForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [v, setV] = useState(""), [err, setErr] = useState("");
  return (
    <form className="grid gap-4" onSubmit={(e) => {
      e.preventDefault();
      const token = v.trim().match(/(?:\/t\/|^)([\w-]{20,60})\/?(?:[?#].*)?$/)?.[1];
      if (token) router.push(`/t/${token}`); else setErr(t("Ce lien ne ressemble pas à un TrustDeal Link. Copie-le en entier.", "This does not look like a TrustDeal Link. Copy the whole link."));
    }}>
      <Area label={t("Lien reçu du vendeur", "Link from the seller")} rows={3} placeholder="https://…/t/…" value={v} error={err} onChange={(e) => { setV(e.target.value); setErr(""); }} />
      <Button>{t("Voir la transaction", "View the deal")}</Button>
    </form>
  );
}
