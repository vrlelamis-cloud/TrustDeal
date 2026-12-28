"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DirectMethod } from "@/generated/prisma/enums";
import { DIRECT_METHOD, pick } from "@/lib/labels";
import { useSubmit } from "./api-client";
import { Choices, Field, FormError } from "./form";
import { useI18n } from "./i18n-provider";
import { Button, Notice } from "./ui";

/** Paiement direct : l'argent passe de l'acheteur au vendeur. Ces formulaires notent ce que chacun déclare, rien de plus. */
export function MethodFields({ method, reference, onMethod, onReference, errors }: { method: DirectMethod | ""; reference: string; onMethod: (m: DirectMethod) => void; onReference: (v: string) => void; errors: Record<string, string> }) {
  const { t, lang } = useI18n();
  return (
    <>
      <Choices<DirectMethod> legend={t("Comment as-tu payé ?", "How did you pay?")} value={method} onChange={onMethod} error={errors.method} options={(Object.keys(DIRECT_METHOD) as DirectMethod[]).map((value) => ({ value, label: pick(DIRECT_METHOD[value], lang) }))} />
      {(method === "MTN_MOMO" || method === "ORANGE_MONEY") && <Field label={t("Référence de l'opération (facultatif)", "Transaction reference (optional)")} hint={t("Elle est dans le message de ton opérateur. Le vendeur la verra.", "It is in your operator's message. The seller will see it.")} maxLength={80} value={reference} error={errors.reference} onChange={(e) => onReference(e.target.value)} />}
    </>
  );
}

export function DeclarePayment({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [method, setMethod] = useState<DirectMethod | "">(""), [reference, setReference] = useState("");
  return (
    <form noValidate className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call(`/transactions/${id}/declare-payment`, { body: { method: method || undefined, reference } }); router.push(`/transactions/${id}`); router.refresh(); }); }}>
      <MethodFields method={method} reference={reference} onMethod={setMethod} onReference={setReference} errors={fields} />
      <FormError error={error} />
      <Button busy={busy}>{t("J'ai payé le vendeur", "I paid the seller")}</Button>
    </form>
  );
}

/** Seul le vendeur répond : TrustDeal ne voit pas son compte. */
export function AnswerPayment({ id, early }: { id: string; early: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const answer = (received: boolean) => run(async (call) => { await call(`/transactions/${id}/answer-payment`, { body: { received } }); router.refresh(); });
  return (
    <div className="grid gap-3">
      <Notice tone="amber">{t("Regarde ton solde, pas un SMS : il existe de faux messages.", "Check your balance, not a text: fake messages exist.")}</Notice>
      <FormError error={error} />
      <Button busy={busy} onClick={() => answer(true)}>{t("Oui, j'ai reçu l'argent", "Yes, I got the money")}</Button>
      {early && <Button variant="ghost" className="border-primary-strong" busy={busy} onClick={() => answer(false)}>{t("Non, rien n'est arrivé", "No, nothing arrived")}</Button>}
    </div>
  );
}
