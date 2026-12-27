"use client";
import { Check as CheckIcon, Copy, MessageCircle, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { DeliveryMethod, DisputeReason, FeePayer, PaymentMethod, ProductCategory } from "@/generated/prisma/enums";
import { formatXaf } from "@/lib/format";
import { CATEGORY, DELIVERY, METHOD, pick, REASON } from "@/lib/labels";
import { computeBreakdown } from "@/lib/money";
import { useSubmit } from "./api-client";
import { Breakdown } from "./deal";
import { Area, Check, Choices, Field, FormError, PhotoPicker, Select } from "./form";
import { useI18n } from "./i18n-provider";
import { Button, buttonClass, Card, Notice } from "./ui";

const entries = <K extends string>(l: Record<K, readonly [string, string]>, lang: "fr" | "en") => (Object.keys(l) as K[]).map((k) => [k, pick(l[k], lang)] as [K, string]);
const digits = (s: string) => s.replace(/\D/g, "").slice(0, 9);
const spaced = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function CreateDeal({ commissionBps, defaultFeePayer, city }: { commissionBps: number; defaultFeePayer: FeePayer; city: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run, touch } = useSubmit();
  const [v, set] = useState({ name: "", description: "", category: "" as ProductCategory | "", price: "", delivery: "", feePayer: defaultFeePayer, photoIds: [] as string[], sellerCity: city, deliveryCity: "", deliveryMethod: "" as DeliveryMethod | "", receiptConditions: "", invitedEmail: "" });
  const up = (p: Partial<typeof v>) => { set((o) => ({ ...o, ...p })); touch(...Object.keys(p).map((k) => (k === "price" ? "priceXaf" : k === "delivery" ? "deliveryFeeXaf" : k))); };
  const txt = (k: "name" | "description" | "sellerCity" | "deliveryCity" | "receiptConditions" | "invitedEmail") => ({ value: v[k], error: fields[k], onChange: (e: { target: { value: string } }) => up({ [k]: e.target.value }) });
  let quote = null;
  try { quote = computeBreakdown({ priceXaf: Number(v.price), deliveryFeeXaf: Number(v.delivery || 0), commissionBps, feePayer: v.feePayer }); } catch { /* prix pas encore valide */ }
  const form = useRef<HTMLFormElement>(null);
  const attempt = useRef(0);
  useEffect(() => { if (error && attempt.current) { attempt.current = 0; form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.scrollIntoView({ block: "center" }); } }, [error]);
  return (
    <form ref={form} noValidate className="grid gap-5" onSubmit={(e) => {
      e.preventDefault(); attempt.current = 1;
      void run(async (call) => {
        const r = await call<{ id: string }>("/transactions", { body: {
          name: v.name, description: v.description, category: v.category || undefined, priceXaf: v.price ? Number(v.price) : undefined, deliveryFeeXaf: Number(v.delivery || 0), feePayer: v.feePayer,
          photoIds: v.photoIds, sellerCity: v.sellerCity, deliveryCity: v.deliveryCity, deliveryMethod: v.deliveryMethod || undefined, receiptConditions: v.receiptConditions, invitedEmail: v.invitedEmail.trim() || undefined,
        } });
        router.push(`/transactions/${r.id}?nouveau=1`); router.refresh();
      });
    }}>
      <Card className="grid gap-4">
        <h2 className="text-xl">{t("Le produit", "The item")}</h2>
        <PhotoPicker label="Photos" purpose="PRODUCT_PHOTO" ids={v.photoIds} onChange={(photoIds) => up({ photoIds })} hint={t("Jusqu'à 5 photos réelles du produit.", "Up to 5 real photos of the item.")} />
        <Field label={t("Nom du produit", "Item name")} placeholder={t("Ex. iPhone 12, 128 Go, noir", "E.g. iPhone 12, 128 GB, black")} maxLength={100} {...txt("name")} />
        <Select label={t("Catégorie", "Category")} value={v.category} error={fields.category} options={entries(CATEGORY, lang)} onChange={(e) => up({ category: e.target.value as ProductCategory })} />
        <Area label="Description" maxLength={2000} hint={t("Dis l'état réel, les défauts et ce qui est inclus.", "State the real condition, any defects and what is included.")} {...txt("description")} />
      </Card>
      <Card className="grid gap-4">
        <h2 className="text-xl">{t("Le prix", "The price")}</h2>
        <Field label={t("Prix du produit", "Item price")} inputMode="numeric" suffix="FCFA" value={spaced(v.price)} error={fields.priceXaf} onChange={(e) => up({ price: digits(e.target.value) })} />
        <Field label={t("Frais de livraison (facultatif)", "Delivery fee (optional)")} inputMode="numeric" suffix="FCFA" value={spaced(v.delivery)} error={fields.deliveryFeeXaf} onChange={(e) => up({ delivery: digits(e.target.value) })} />
        <Choices<FeePayer> legend={t("Qui paie la commission ?", "Who pays the fee?")} value={v.feePayer} onChange={(feePayer) => up({ feePayer })} error={fields.feePayer}
          options={[{ value: "BUYER", label: t("L'acheteur", "The buyer") }, { value: "SELLER", label: t("Moi, le vendeur", "Me, the seller") }, { value: "SPLIT", label: t("Moitié-moitié", "Half each") }]} />
        {quote && <div className="rounded-2xl bg-sunken px-4 py-1"><Breakdown a={{ ...quote, feePayer: v.feePayer }} lang={lang} t={t} view="ALL" /></div>}
      </Card>
      <Card className="grid gap-4">
        <h2 className="text-xl">{t("La livraison", "Delivery")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Ta ville", "Your city")} placeholder="Yaoundé" {...txt("sellerCity")} />
          <Field label={t("Ville de livraison", "Delivery city")} placeholder="Douala" {...txt("deliveryCity")} />
        </div>
        <Select label={t("Mode de livraison", "Delivery method")} value={v.deliveryMethod} error={fields.deliveryMethod} options={entries(DELIVERY, lang)} onChange={(e) => up({ deliveryMethod: e.target.value as DeliveryMethod })} />
        <Area label={t("Conditions de réception", "Conditions on delivery")} hint={t("Ce que l'acheteur doit vérifier avant de confirmer.", "What the buyer must check before confirming.")} placeholder={t("Ex. vérifier que l'écran s'allume et que le chargeur est présent.", "E.g. check the screen turns on and the charger is included.")} maxLength={1000} {...txt("receiptConditions")} />
      </Card>
      <Card><Field label={t("Email de l'acheteur (facultatif)", "Buyer's email (optional)")} type="email" autoCapitalize="none" hint={t("Sinon, tu partageras le lien toi-même.", "Otherwise, you will share the link yourself.")} {...txt("invitedEmail")} /></Card>
      <FormError error={error} />
      <Button busy={busy}>{t("Créer la transaction", "Create the deal")}</Button>
    </form>
  );
}

export function ShareLink({ id, url, status, product, price, expires }: { id: string; url: string; status: "ACTIVE" | "ACCEPTED" | "REVOKED" | "EXPIRED"; product: string; price: string; expires: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [copied, setCopied] = useState(false);
  const text = `${t("Voici ma vente sur TrustDeal", "Here is my deal on TrustDeal")} : ${product}, ${price}. ${t("Regarde le produit et les conditions ici", "See the item and terms here")} : ${url}`;
  const renew = () => run(async (call) => { await call(`/transactions/${id}/invitation`, { body: {} }); router.refresh(); });
  if (status !== "ACTIVE")
    return <Card className="grid gap-3"><h2 className="text-xl">TrustDeal Link</h2><Notice tone="amber">{status === "EXPIRED" ? t("Le lien a expiré.", "The link has expired.") : t("Le lien est désactivé.", "The link is disabled.")}</Notice><FormError error={error} /><Button busy={busy} onClick={renew}>{t("Créer un nouveau lien", "Create a new link")}</Button></Card>;
  return (
    <Card className="grid gap-3">
      <h2 className="text-xl">TrustDeal Link</h2>
      <p className="text-soft">{t("Envoie ce lien à ton acheteur. Valable jusqu'au", "Send this link to your buyer. Valid until")} {expires}.</p>
      <p className="rounded-2xl bg-sunken px-3.5 py-3 text-[0.95rem] break-all">{url}</p>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={buttonClass("safe")}><MessageCircle className="size-5" aria-hidden />{t("Partager sur WhatsApp", "Share on WhatsApp")}</a>
      <Button variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt(t("Copie ce lien", "Copy this link"), url); } }}>
        {copied ? <CheckIcon className="pop size-5" /> : <Copy className="size-5" />}{copied ? t("Lien copié", "Link copied") : t("Copier le lien", "Copy link")}
      </Button>
      <FormError error={error} />
      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" busy={busy} onClick={renew}>{t("Changer le lien", "Replace link")}</Button>
        <Button variant="ghost" busy={busy} onClick={() => run(async (call) => { await call(`/transactions/${id}/invitation`, { method: "DELETE" }); router.refresh(); })}>{t("Désactiver", "Disable")}</Button>
      </div>
    </Card>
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
      <Button busy={busy}>{demo ? t("Payer en démo", "Pay (demo)") : t("Payer", "Pay")} {formatXaf(amount, lang)}</Button>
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

export function ReceiveForm({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/transactions/${id}/receive`, { body: { confirmConform: ok } }); router.push(`/transactions/${id}`); router.refresh(); }); }}>
      <Check checked={ok} onChange={setOk} error={fields.confirmConform}>{t("J'ai le produit en main, je l'ai vérifié et il est conforme.", "I have the item in hand, I checked it and it is as described.")}</Check>
      <FormError error={error} />
      <Button variant="safe" busy={busy}>{t("Confirmer la réception", "Confirm delivery")}</Button>
    </form>
  );
}

export function CancelDeal({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [open, setOpen] = useState(false), [reason, setReason] = useState("");
  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)}>{t("Annuler la transaction", "Cancel the deal")}</Button>;
  return (
    <Card>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/transactions/${id}/cancel`, { body: { reason } }); router.refresh(); }); }}>
        <Field label={t("Pourquoi annules-tu ?", "Why are you cancelling?")} hint={t("L'autre personne sera prévenue. L'annulation est définitive.", "The other person will be told. Cancelling is final.")} value={reason} error={fields.reason} onChange={(e) => setReason(e.target.value)} />
        <FormError error={error} />
        <div className="grid grid-cols-2 gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Retour", "Back")}</Button><Button variant="danger" busy={busy}>{t("Annuler la transaction", "Cancel the deal")}</Button></div>
      </form>
    </Card>
  );
}

export function DisputeForm({ id, shipped }: { id: string; shipped: boolean }) {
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
      <Button variant="danger" busy={busy}>{t("Ouvrir le litige", "Open the dispute")}</Button>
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
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}/5`} onClick={() => setRating(n)} className="grid size-12 place-items-center rounded-xl text-primary"><Star key={`${n <= rating}`} className={`size-8 ${n <= rating ? "pop" : ""}`} style={{ animationDelay: `${n * 45}ms` }} fill={n <= rating ? "currentColor" : "none"} /></button>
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
