"use client";
import { Download, RefreshCw, WifiOff } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useI18n } from "./i18n-provider";
import { Button } from "./ui";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
const publish = (e: InstallEvent | null) => { installEvent = e; listeners.forEach((l) => l()); };
const online = (cb: () => void) => { addEventListener("online", cb); addEventListener("offline", cb); return () => { removeEventListener("online", cb); removeEventListener("offline", cb); }; };

/** Présent sur toutes les pages : service worker, perte de réseau, nouvelle version. */
export function AppStatus() {
  const { t } = useI18n();
  const isOnline = useSyncExternalStore(online, () => navigator.onLine, () => true);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    const keep = (e: Event) => { e.preventDefault(); publish(e as InstallEvent); };
    const done = () => publish(null);
    addEventListener("beforeinstallprompt", keep); addEventListener("appinstalled", done);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    // Au bout de 25 s, les animations d'arrivée sont connues : elles se taisent jusqu'à la fermeture du navigateur
    const calm = setTimeout(() => { document.cookie = "td_calm=1; Path=/; SameSite=Lax"; document.documentElement.classList.add("calm"); }, 25_000);
    let last = Date.now();
    const check = async () => {
      if (document.hidden || Date.now() - last < 120_000) return;
      last = Date.now();
      try { const r = await fetch("/api/v1/version", { cache: "no-store" }); if (r.ok && (await r.json()).version !== process.env.NEXT_PUBLIC_BUILD) setFresh(true); } catch { /* hors connexion */ }
    };
    document.addEventListener("visibilitychange", check);
    const id = setInterval(check, 600_000);
    return () => { removeEventListener("beforeinstallprompt", keep); removeEventListener("appinstalled", done); document.removeEventListener("visibilitychange", check); clearInterval(id); clearTimeout(calm); };
  }, []);
  if (isOnline && !fresh) return null;
  return (
    <div role="status" className="enter fixed inset-x-3 top-3 z-30 mx-auto flex max-w-md items-center gap-3 rounded-box bg-ink px-4 py-2.5 text-page ring-4 ring-page">
      {!isOnline ? <><WifiOff className="size-5 shrink-0" aria-hidden /><span>{t("Hors connexion. Rien n'est perdu, reviens quand le réseau est là.", "You are offline. Nothing is lost, come back when the network returns.")}</span></>
        : <><RefreshCw className="size-5 shrink-0" aria-hidden /><span className="flex-1">{t("Une nouvelle version est prête.", "A new version is ready.")}</span><button type="button" onClick={() => location.reload()} className="min-h-11 rounded-box px-2 font-bold underline underline-offset-4">{t("Actualiser", "Refresh")}</button></>}
    </div>
  );
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
/** Visible seulement si l'installation est possible et pas déjà faite. */
export function InstallApp() {
  const { t } = useI18n();
  const event = useSyncExternalStore(subscribe, () => installEvent, () => null);
  const [ios, setIos] = useState(false);
  useEffect(() => setIos(/iPhone|iPad/.test(navigator.userAgent) && !matchMedia("(display-mode: standalone)").matches), []);
  if (!event && !ios) return null;
  return (
    <section className="grid gap-3 rounded-sheet bg-primary-soft p-5">
      <div><h2 className="text-xl">{t("Mets TrustDeal sur ton écran d'accueil", "Put TrustDeal on your home screen")}</h2><p className="mt-1">{t("Il s'ouvre comme une application, sans passer par un magasin.", "It opens like an app, with no app store.")}</p></div>
      {event ? <Button onClick={async () => { await event.prompt(); await event.userChoice; publish(null); }}><Download className="size-5" aria-hidden />{t("Installer l'application", "Install the app")}</Button>
        : <p className="font-semibold">{t("Dans Safari, touche Partager, puis « Sur l'écran d'accueil ».", "In Safari, tap Share, then “Add to Home Screen”.")}</p>}
    </section>
  );
}
