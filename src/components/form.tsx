"use client";
import { Camera, Eye, EyeOff, Loader2, X } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ApiError, api } from "./api-client";
import { useI18n } from "./i18n-provider";

const control = "w-full rounded-xl border bg-surface px-3.5 py-3 text-base text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";
const border = (e?: string) => (e ? "border-alert" : "border-line");
type Common = { label: string; hint?: ReactNode; error?: string };

function Wrap({ id, label, hint, error, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-d`} className="mt-1 text-[0.95rem] text-soft">{hint}</p>}
      {error && <p id={`${id}-d`} role="alert" className="mt-1 font-semibold text-alert-ink">{error}</p>}
    </div>
  );
}
export function Field({ label, hint, error, suffix, ...p }: Common & InputHTMLAttributes<HTMLInputElement> & { suffix?: string }) {
  const id = useId();
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const pwd = p.type === "password";
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        <input {...p} id={id} type={pwd && show ? "text" : p.type} aria-invalid={!!error} aria-describedby={hint || error ? `${id}-d` : undefined}
          className={`${control} ${border(error)} ${suffix ? "pr-16" : pwd ? "pr-14" : ""}`} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center font-semibold text-soft">{suffix}</span>}
        {pwd && (
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-soft" aria-label={show ? t("Masquer le mot de passe", "Hide password") : t("Afficher le mot de passe", "Show password")}>
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
    </Wrap>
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
      <label className={`flex min-h-12 items-start gap-3 rounded-xl border p-3.5 ${checked ? "border-safe bg-safe-soft" : border(error)}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#15803d]" />
        <span>{children}</span>
      </label>
      {error && <p role="alert" className="mt-1 font-semibold text-alert-ink">{error}</p>}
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
          <label key={o.value} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3.5 py-3 has-focus-visible:outline-3 has-focus-visible:outline-primary ${value === o.value ? "border-primary bg-primary-soft" : `${border(error)} bg-surface`}`}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="size-5 shrink-0 accent-primary" />
            <span><span className="font-semibold">{o.label}</span>{o.detail && <span className="block text-[0.95rem] text-soft">{o.detail}</span>}</span>
          </label>
        ))}
      </div>
      {error && <p role="alert" className="mt-1 font-semibold text-alert-ink">{error}</p>}
    </fieldset>
  );
}
export const FormError = ({ error }: { error: ApiError | null }) =>
  error ? <p role="alert" className="rounded-xl bg-alert-soft px-4 py-3 font-semibold text-alert-ink">{error.message}</p> : null;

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
          <div key={x} className="relative aspect-square overflow-hidden rounded-xl bg-sunken">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {previews[x] && <img src={previews[x]} alt="" className="size-full object-cover" />}
            <button type="button" onClick={() => onChange(ids.filter((i) => i !== x))} className="absolute top-1 right-1 grid size-9 place-items-center rounded-lg bg-[#102a56] text-white" aria-label={t("Retirer la photo", "Remove photo")}><X className="size-5" /></button>
          </div>
        ))}
        {ids.length < max && (
          <label htmlFor={id} className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-soft has-focus-visible:outline-3 has-focus-visible:outline-primary">
            <span className="grid justify-items-center gap-1 text-center text-sm font-semibold">
              {busy ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}{busy ? t("Envoi…", "Sending…") : t("Ajouter", "Add")}
            </span>
            <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} disabled={busy} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} className="sr-only" />
          </label>
        )}
      </div>
      {hint && <p className="mt-1 text-[0.95rem] text-soft">{hint}</p>}
      {error && <p role="alert" className="mt-1 font-semibold text-alert-ink">{error}</p>}
    </div>
  );
}
