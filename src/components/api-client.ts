"use client";
import { useCallback, useState } from "react";
import { useI18n } from "./i18n-provider";

export class ApiError extends Error {
  constructor(message: string, public code: string, public fields: Record<string, string> = {}) { super(message); }
}
type Opts = { method?: string; body?: unknown; raw?: Blob; headers?: Record<string, string>; confirmed?: boolean };

let ask: (() => Promise<boolean>) | null = null;
export const onAskPassword = (fn: typeof ask) => { ask = fn; };
const askPassword = async () => (ask ? ask() : false);

export async function api<R = unknown>(path: string, o: Opts = {}, offline = "Connexion Internet indisponible. Vérifie ton réseau et réessaie."): Promise<R> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method: o.method ?? (o.body !== undefined || o.raw ? "POST" : "GET"),
      headers: { ...(o.raw ? {} : { "Content-Type": "application/json" }), ...o.headers },
      body: o.raw ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined),
    });
  } catch { throw new ApiError(offline, "OFFLINE"); }
  const data = await res.json().catch(() => null);
  // Action sensible : on redemande le mot de passe, puis on rejoue la même demande une seule fois
  if (data?.error?.code === "CONFIRM_PASSWORD" && !o.confirmed && (await askPassword())) return api(path, { ...o, confirmed: true }, offline);
  if (!res.ok) throw new ApiError(data?.error?.message ?? `Erreur ${res.status}`, data?.error?.code ?? "UNKNOWN", data?.error?.fields);
  return data as R;
}

/** État commun à tous les formulaires : chargement, message d'erreur, champs signalés. */
export function useSubmit() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const run = useCallback(async <R,>(fn: (call: <X = unknown>(path: string, o?: Opts) => Promise<X>) => Promise<R>): Promise<R | undefined> => {
    setBusy(true); setError(null);
    try {
      return await fn((path, o) => api(path, o, t("Connexion Internet indisponible. Vérifie ton réseau et réessaie.", "No internet connection. Check your network and try again.")));
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(t("Un problème est survenu. Réessaie.", "Something went wrong. Try again."), "UNKNOWN"));
    } finally { setBusy(false); }
  }, [t]);
  /** Retire l'erreur d'un champ dès que la personne le corrige. */
  const touch = useCallback((...keys: string[]) => setError((e) => {
    if (!e || !keys.some((k) => k in e.fields)) return e;
    const rest = Object.fromEntries(Object.entries(e.fields).filter(([k]) => !keys.includes(k)));
    return Object.keys(rest).length ? new ApiError(e.message, e.code, rest) : null;
  }), []);
  return { busy, error, fields: error?.fields ?? {}, run, setError, touch };
}
