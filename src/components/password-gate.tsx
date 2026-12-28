"use client";
import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { onAskPassword, useSubmit } from "./api-client";
import { Field, FormError } from "./form";
import { useI18n } from "./i18n-provider";
import { Button } from "./ui";

/** Fenêtre ouverte par le serveur quand une action sensible demande le mot de passe. */
export function PasswordGate() {
  const { t } = useI18n();
  const { busy, error, fields, run, setError } = useSubmit();
  const dialog = useRef<HTMLDialogElement>(null), answer = useRef<(ok: boolean) => void>(null);
  const [password, setPassword] = useState("");
  useEffect(() => {
    onAskPassword(() => new Promise((ok) => { answer.current = ok; dialog.current?.showModal(); }));
    return () => onAskPassword(null);
  }, []);
  const close = (ok: boolean) => { answer.current?.(ok); answer.current = null; setPassword(""); setError(null); dialog.current?.close(); };
  return (
    <dialog ref={dialog} onClose={() => close(false)} aria-labelledby="gate-title" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-sheet border border-line bg-surface p-5 text-ink backdrop:bg-navy/75">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async (call) => { await call("/me/confirm", { body: { password } }); close(true); }); }}>
        <div><h2 id="gate-title" className="text-xl">{t("Confirme avec ton mot de passe", "Confirm with your password")}</h2><p className="mt-1 text-soft">{t("Cette action est sensible. Tu ne le referas pas pendant 10 minutes.", "This action is sensitive. You will not be asked again for 10 minutes.")}</p></div>
        <Field label={t("Mot de passe actuel", "Current password")} type="password" autoComplete="current-password" icon={<Lock />} value={password} error={fields.password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
        {!fields.password && <FormError error={error} />}
        <Button busy={busy}>{t("Confirmer", "Confirm")}</Button>
        <Button type="button" variant="ghost" onClick={() => close(false)}>{t("Annuler", "Cancel")}</Button>
      </form>
    </dialog>
  );
}
