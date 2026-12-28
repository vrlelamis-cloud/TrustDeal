"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DisputeOutcome, FeePayer } from "@/generated/prisma/enums";
import { OUTCOME, pick } from "@/lib/labels";
import { useSubmit } from "./api-client";
import { Area, Choices, Field, FormError } from "./form";
import { useI18n } from "./i18n-provider";
import { Button, type Variant } from "./ui";

/** Toute action d'administration demande un motif, enregistré dans un historique non modifiable. */
export function ReasonAction({ path, field = "reason", options, open: opener }: { path: string; field?: "reason" | "message"; options: { label: string; body?: Record<string, unknown>; variant?: Variant }[]; open?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [open, setOpen] = useState(!opener), [reason, setReason] = useState("");
  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)}>{opener}</Button>;
  return (
    <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
      <Area rows={2} label={field === "message" ? t("Message aux deux parties", "Message to both parties") : t("Motif", "Reason")} value={reason} error={fields[field]} onChange={(e) => setReason(e.target.value)} />
      <FormError error={error} />
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <Button key={o.label} type="button" variant={o.variant ?? "primary"} busy={busy} onClick={() => run(async (call) => { await call(path, { body: { ...o.body, [field]: reason } }); setReason(""); if (opener) setOpen(false); router.refresh(); })}>{o.label}</Button>)}
        {opener && <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("Fermer", "Close")}</Button>}
      </div>
    </form>
  );
}
export function ResolveForm({ id, seller, buyer, direct }: { direct: boolean; id: string; seller: string; buyer: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [outcome, setOutcome] = useState<DisputeOutcome | "">(""), [reason, setReason] = useState("");
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/admin/disputes/${id}/resolve`, { body: { outcome: outcome || undefined, reason } }); router.refresh(); }); }}>
      <Choices<DisputeOutcome> legend={t("Décision", "Decision")} value={outcome} onChange={setOutcome} error={fields.outcome} options={[
        ...(direct ? [{ value: "CANCEL_DEAL" as const, label: pick(OUTCOME.CANCEL_DEAL, lang), detail: t("Aucun argent n'est rendu par TrustDeal", "TrustDeal returns no money") }, { value: "COMPLETE_DEAL" as const, label: pick(OUTCOME.COMPLETE_DEAL, lang) }] : [{ value: "REFUND_BUYER" as const, label: pick(OUTCOME.REFUND_BUYER, lang), detail: buyer }, { value: "RELEASE_SELLER" as const, label: pick(OUTCOME.RELEASE_SELLER, lang), detail: seller }]),
        { value: "RESUME_TRANSACTION", label: pick(OUTCOME.RESUME_TRANSACTION, lang), detail: t("Les parties se sont mises d'accord", "The parties reached an agreement") }]} />
      <Area label={t("Justification, visible par les deux parties", "Justification, visible to both parties")} value={reason} error={fields.reason} onChange={(e) => setReason(e.target.value)} />
      <FormError error={error} />
      <Button variant="danger" busy={busy}>{t("Rendre la décision définitive", "Make the decision final")}</Button>
    </form>
  );
}
export function PlatformSettings({ initial }: { initial: { commissionBps: number; defaultFeePayer: FeePayer; invitationHours: number } }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [rate, setRate] = useState(String(initial.commissionBps / 100).replace(".", ",")), [payer, setPayer] = useState(initial.defaultFeePayer), [hours, setHours] = useState(String(initial.invitationHours)), [reason, setReason] = useState("");
  // Conversion du texte vers des points de base entiers, sans calcul flottant
  const toBps = () => { const m = rate.trim().match(/^(\d{1,2})(?:[.,](\d{1,2}))?$/); return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : NaN; };
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/admin/settings", { method: "PUT", body: { commissionBps: toBps(), defaultFeePayer: payer, invitationHours: Number(hours), reason } }); setReason(""); router.refresh(); }); }}>
      <Field label={t("Commission", "Fee")} inputMode="decimal" suffix="%" value={rate} error={fields.commissionBps && t("Entre 0 et 20 %, deux décimales au plus", "Between 0 and 20%, two decimals at most")} hint={t("S'applique seulement aux nouvelles transactions.", "Only applies to new deals.")} onChange={(e) => setRate(e.target.value)} />
      <Choices<FeePayer> legend={t("Qui paie par défaut", "Default payer")} value={payer} onChange={setPayer} options={[{ value: "BUYER", label: t("L'acheteur", "The buyer") }, { value: "SELLER", label: t("Le vendeur", "The seller") }, { value: "SPLIT", label: t("Moitié-moitié", "Half each") }]} />
      <Field label={t("Durée d'un lien d'invitation", "Invitation link lifetime")} inputMode="numeric" suffix={t("heures", "hours")} value={hours} error={fields.invitationHours} onChange={(e) => setHours(e.target.value)} />
      <Field label={t("Motif du changement", "Reason for the change")} value={reason} error={fields.reason} onChange={(e) => setReason(e.target.value)} />
      <FormError error={error} />
      <Button busy={busy}>{t("Enregistrer", "Save")}</Button>
    </form>
  );
}
