"use client";
import { Camera, Eye, EyeOff, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ApiError, api } from "./api-client";
import { useI18n } from "./i18n-provider";

const control = "w-full rounded-box border bg-surface px-4 py-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-200 focus:border-primary-strong focus:ring-3 focus:ring-primary-strong/25";
const border = (e?: string) => (e ? "border-alert" : "border-field");
const alertCls = "enter mt-1 font-semibold text-alert-ink";
type Common = { label: string; hint?: ReactNode; error?: string };

function Wrap({ id, label, hint, error, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-d`} className="mt-1 text-[0.95rem] text-soft">{hint}</p>}
      {error && <p id={`${id}-d`} role="alert" className={alertCls}>{error}</p>}
    </div>
  );
}
/** `icon` : repère à gauche. `valid` : coche verte, seulement quand la saisie a la bonne forme. */
export function Field({ label, hint, error, suffix, icon, valid, ...p }: Common & InputHTMLAttributes<HTMLInputElement> & { suffix?: string; icon?: ReactNode; valid?: boolean }) {
  const id = useId();
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const pwd = p.type === "password";
  const watchCaps = (e: KeyboardEvent<HTMLInputElement>) => setCaps(!!e.getModifierState?.("CapsLock"));
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <div className="group relative">
        {icon && <span className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-soft transition-colors group-focus-within:text-primary-strong [&>svg]:size-5" aria-hidden>{icon}</span>}
        <input {...p} {...(pwd ? { onKeyUp: watchCaps, onBlur: () => setCaps(false) } : {})} id={id} type={pwd && show ? "text" : p.type} aria-invalid={!!error} aria-describedby={hint || error ? `${id}-d` : undefined}
          className={`${control} ${border(error)} ${icon ? "pl-12" : ""} ${suffix ? "pr-16" : pwd ? "pr-14" : valid !== undefined ? "pr-12" : ""}`} />
        {valid && !error && <span className="pop pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-safe-ink" aria-hidden><Tick /></span>}
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center font-semibold text-soft">{suffix}</span>}
        {pwd && (
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-soft" aria-label={show ? t("Masquer le mot de passe", "Hide password") : t("Afficher le mot de passe", "Show password")}>
            <span key={String(show)} className="pop">{show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</span>
          </button>
        )}
      </div>
      {caps && <p role="status" className="enter mt-1 text-[0.95rem] font-semibold text-wait-ink">{t("Verrouillage des majuscules activé", "Caps Lock is on")}</p>}
    </Wrap>
  );
}
export const Tick = () => (
  <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path className="draw" pathLength={1} d="m4 10.500 4 4 8-9" /></svg>
);
/** Un seul vrai champ (collage et code automatique du téléphone marchent), dessiné en six cases. */
export function CodeField({ label, hint, error, value, onChange }: Common & { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <div className="group relative">
        <input id={id} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus
          aria-invalid={!!error} aria-describedby={hint || error ? `${id}-d` : undefined} className="absolute inset-0 z-10 w-full cursor-text rounded-box text-transparent caret-transparent opacity-0" />
        <div className={`grid grid-cols-6 gap-2 ${error ? "shake" : ""}`} aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`amount grid h-14 place-items-center rounded-box border bg-surface text-2xl transition duration-200 ${border(error)} ${i === Math.min(value.length, 5) ? "group-focus-within:border-primary-strong group-focus-within:ring-3 group-focus-within:ring-primary-strong/25" : ""}`}>
              {value[i] && <span key={value[i]} className="pop">{value[i]}</span>}
            </span>
          ))}
        </div>
      </div>
    </Wrap>
  );
}
export function Switch({ checked, onChange, label, detail }: { checked: boolean; onChange: (v: boolean) => void; label: string; detail?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span><span className="font-semibold">{label}</span>{detail && <span className="block text-[0.95rem] text-soft">{detail}</span>}</span>
      <span className="relative shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0" />
        <span className="block h-8 w-13 rounded-full bg-field transition-colors duration-200 peer-checked:bg-safe peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-strong" />
        <span className="absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform duration-300 ease-snap peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
export function Area({ label, hint, error, ...p }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <Wrap id={id} label={label} hint={hint} error={error}><textarea rows={4} {...p} id={id} aria-invalid={!!error} className={`${control} ${border(error)}`} /></Wrap>;
}
export function Select({ label, hint, error, options, ...p }: Common & SelectHTMLAttributes<HTMLSelectElement> & { options: [string, string][] }) {
  const id = useId();
  const { t } = useI18n();
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <select {...p} id={id} aria-invalid={!!error} className={`${control} ${border(error)}`}>
        {p.value === "" && <option value="">{t("Choisir", "Choose")}</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Wrap>
  );
}
export function Check({ checked, onChange, error, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className={`flex min-h-12 items-start gap-3 rounded-box border p-4 transition-colors duration-200 ${checked ? "border-safe bg-safe-soft" : border(error)}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-safe" />
        <span className="min-w-0 wrap-break-word">{children}</span>
      </label>
      {error && <p role="alert" className={alertCls}>{error}</p>}
    </div>
  );
}
/** Choix unique sous forme de grandes tuiles, plus simple qu'une liste déroulante. */
export function Choices<V extends string>({ legend, value, onChange, options, error }: { legend: string; value: V | ""; onChange: (v: V) => void; options: { value: V; label: string; detail?: string }[]; error?: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      <div className="grid gap-2">
        {options.map((o) => (
          <label key={o.value} className={`flex min-h-12 items-center gap-3 rounded-box border px-4 py-3.5 transition duration-200 active:scale-[0.99] has-focus-visible:outline-3 has-focus-visible:outline-primary-strong ${value === o.value ? "border-primary bg-primary-soft" : `${border(error)} bg-surface`}`}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="size-5 shrink-0 accent-primary" />
            <span><span className="font-semibold">{o.label}</span>{o.detail && <span className="block text-[0.95rem] text-soft">{o.detail}</span>}</span>
          </label>
        ))}
      </div>
      {error && <p role="alert" className={alertCls}>{error}</p>}
    </fieldset>
  );
}
/** Message général. Après un envoi refusé, amène aussi la personne sur le premier champ à corriger. */
export function FormError({ error }: { error: ApiError | null }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const count = Object.keys(error?.fields ?? {}).length, seen = useRef(0);
  useEffect(() => {
    if (count > seen.current) ref.current?.closest("form")?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    seen.current = count;
  }, [count]);
  return error ? <p ref={ref} role="alert" className="shake rounded-box bg-alert-soft px-4 py-3 font-semibold text-alert-ink">{error.message}</p> : null;
}

/** Réduit la photo sur le téléphone avant l'envoi : une photo de 5 Mo devient ~150 Ko. */
async function shrink(file: File, max: number): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.8));
    return out && out.size < file.size ? out : file;
  } catch { return file; }
}
export function PhotoPicker({ label, hint, purpose, ids, onChange, max = 5 }: { label: string; hint?: string; purpose: "PRODUCT_PHOTO" | "DISPUTE_EVIDENCE" | "IDENTITY_DOCUMENT"; ids: string[]; onChange: (ids: string[]) => void; max?: number }) {
  const { t } = useI18n();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState<Record<string, string>>({});
  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setError("");
    const next = [...ids];
    try {
      for (const f of [...files].slice(0, max - ids.length)) {
        const blob = await shrink(f, purpose === "PRODUCT_PHOTO" ? 1100 : 1800);
        const r = await api<{ id: string }>(`/files?purpose=${purpose}`, { raw: blob });
        next.push(r.id);
        setPreviews((p) => ({ ...p, [r.id]: URL.createObjectURL(blob) }));
      }
    } catch (e) { setError((e as Error).message); }
    onChange(next); setBusy(false);
  }
  return (
    <div>
      <p className="mb-1.5 font-semibold">{label}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {ids.map((x) => (
          <div key={x} className="pop relative aspect-square overflow-hidden rounded-box bg-sunken">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {<img src={previews[x] ?? `/api/v1/files/${x}`} alt="" className="size-full object-cover" />}
            <button type="button" onClick={() => onChange(ids.filter((i) => i !== x))} className="absolute top-1 right-1 grid size-9 place-items-center rounded-lg bg-navy text-white" aria-label={t("Retirer la photo", "Remove photo")}><X className="size-5" /></button>
          </div>
        ))}
        {ids.length < max && (
          <label htmlFor={id} className="grid aspect-square cursor-pointer place-items-center rounded-box border-2 border-dashed border-line text-soft has-focus-visible:outline-3 has-focus-visible:outline-primary-strong">
            <span className="grid justify-items-center gap-1 text-center text-sm font-semibold">
              {busy ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}{busy ? t("Envoi…", "Sending…") : t("Ajouter", "Add")}
            </span>
            <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} disabled={busy} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} className="sr-only" />
          </label>
        )}
      </div>
      {hint && <p className="mt-1 text-[0.95rem] text-soft">{hint}</p>}
      {error && <p role="alert" className={alertCls}>{error}</p>}
    </div>
  );
}
