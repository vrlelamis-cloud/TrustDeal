"use client";
import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MeetInfo } from "@/server/services/meet";
import { api, ApiError } from "./api-client";
import { useI18n } from "./i18n-provider";
import { MeetHalf } from "./meet-half";
import { Button, ButtonLink, Notice } from "./ui";

const TURN = 60_000; // un tour par minute : lent, pour que deux téléphones restent accordés malgré le réseau

/** Mode Rencontre : même code et même dessin sur les deux téléphones, réglés sur l'heure du serveur. */
export function Meet({ id, seed, role, next, direct = false }: { direct?: boolean; id: string; seed: string; role: "BUYER" | "SELLER"; next: { href: string; label: string } }) {
  const { t } = useI18n();
  const [info, setInfo] = useState<{ codes: string[]; first: number; ms: number; offset: number } | null>(null);
  const [now, setNow] = useState(0), [error, setError] = useState<ApiError | null>(null), [differs, setDiffers] = useState(false), [size, setSize] = useState(300);
  const half = useRef<HTMLDivElement>(null);

  const sync = useCallback(async () => {
    try {
      const sent = Date.now(), r = await api<MeetInfo>(`/transactions/${id}/meet`), back = Date.now();
      // Heure du serveur au retour : on compte la moitié de l'aller-retour
      const offset = r.now + (back - sent) / 2 - back;
      setInfo({ codes: r.codes, first: Math.floor(r.now / r.slotMs), ms: r.slotMs, offset }); setNow(Date.now() + offset); setError(null);
    } catch (e) { setError(e instanceof ApiError ? e : null); }
  }, [id]);
  useEffect(() => { void sync(); }, [sync]);

  const slot = info ? Math.floor(now / info.ms) : 0, code = info?.codes[slot - info.first], left = info ? Math.ceil((info.ms - (now % info.ms)) / 1000) : 0;
  useEffect(() => {
    if (!info) return;
    const tick = setInterval(() => setNow(Date.now() + info.offset), 250);
    return () => clearInterval(tick);
  }, [info]);
  // Dernier code connu en cours : on va chercher la suite, et on réessaie si le réseau manque
  const last = !!info && slot >= info.first + 1;
  useEffect(() => { if (!last) return; void sync(); const again = setInterval(() => void sync(), 5000); return () => clearInterval(again); }, [last, sync]);

  // Écran gardé allumé pendant la rencontre ; retour sur la page : on se recale
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, gone = false;
    const hold = () => { if (document.hidden) return; navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {}); };
    const back = () => { if (!document.hidden) { hold(); void sync(); } };
    hold(); document.addEventListener("visibilitychange", back);
    return () => { gone = true; document.removeEventListener("visibilitychange", back); void lock?.release(); };
  }, [sync]);

  const pattern = code ? `${seed}:${code}` : seed;
  useEffect(() => {
    if (!info || !half.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const turns = [...half.current.querySelectorAll("[data-ring]")].map((el, k) => {
      const a = el.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${k % 2 ? -360 : 360}deg)` }], { duration: TURN, iterations: Infinity });
      a.currentTime = (Date.now() + info.offset) % TURN;
      return a;
    });
    return () => turns.forEach((a) => a.cancel());
  }, [info, pattern]);

  const buyer = role === "BUYER", round = "grid size-12 place-items-center rounded-full border border-field disabled:opacity-40";
  return (
    <>
      <p className={`flex items-center gap-2 px-5 font-semibold ${buyer ? "justify-end text-right" : ""}`}>{!buyer && <ArrowLeft className="size-5 shrink-0" aria-hidden />}{buyer ? t("Le téléphone du vendeur ici", "The seller's phone here") : t("Le téléphone de l'acheteur ici", "The buyer's phone here")}{buyer && <ArrowRight className="size-5 shrink-0" aria-hidden />}</p>
      <div className={`my-3 flex items-center gap-3 ${buyer ? "" : "flex-row-reverse"}`}>
        <div className={`min-w-0 flex-1 ${buyer ? "pl-5" : "pr-5"}`}>
          <p className="text-soft">{t("Votre code commun", "Your shared code")}</p>
          <p className="amount flex min-h-16 items-center gap-[0.2em] text-[clamp(2.6rem,14.5vw,3.6rem)] leading-none" role="status" aria-label={code ? `${t("Code", "Code")} ${[...code].join(" ")}` : undefined}>{code ? [...code].map((c, i) => <span key={`${slot}${i}`} className="digit" style={{ animationDelay: `${i * 40}ms` }} aria-hidden>{c}</span>) : <span className="h-12 w-40 rounded-sheet shimmer" aria-hidden />}</p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full origin-left bg-ink transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${info ? 1 - (now % info.ms) / info.ms : 0})` }} /></div>
          <p className="mt-1.5 text-[0.95rem] text-soft tabular-nums">{code ? `${t("Change dans", "Changes in")} ${left} s` : error ? "" : t("Connexion…", "Connecting…")}</p>
          <div className="mt-5 flex items-center gap-2"><button type="button" className={round} disabled={size <= 220} onClick={() => setSize(size - 20)} aria-label={t("Réduire le sceau", "Make the seal smaller")}><Minus className="size-5" aria-hidden /></button><button type="button" className={round} disabled={size >= 440} onClick={() => setSize(size + 20)} aria-label={t("Agrandir le sceau", "Make the seal larger")}><Plus className="size-5" aria-hidden /></button></div>
          <p className="mt-1.5 text-[0.95rem] text-soft">{t("Règle la taille : les cercles doivent se suivre.", "Adjust the size: the circles should line up.")}</p>
        </div>
        <div className="shrink-0" style={{ width: size / 2 }}><MeetHalf ref={half} seed={pattern} side={role} className="w-full" /></div>
      </div>
      <div className="grid gap-3 px-5 pb-6">
        {error && <Notice tone="red">{error.message} <button type="button" onClick={() => void sync()} className="min-h-11 font-bold underline">{t("Réessayer", "Try again")}</button></Notice>}
        {differs ? (
          <Notice tone="red" title={t("Arrête l'échange", "Stop the exchange")}>{direct ? (buyer ? t("Ne paie rien et ne confirme rien.", "Do not pay or confirm anything.") : t("Garde le produit.", "Keep the item.")) : buyer ? t("Ne confirme rien. L'argent reste gardé par le partenaire.", "Do not confirm anything. The partner still holds the money.") : t("Garde le produit. L'argent reste gardé par le partenaire.", "Keep the item. The partner still holds the money.")} <a className="font-bold underline" href={`/signaler?transaction=${id}`}>{t("Prévenir l'équipe", "Tell the team")}</a> <button type="button" onClick={() => setDiffers(false)} className="mt-1 block min-h-11 font-bold underline">{t("Comparer à nouveau", "Compare again")}</button></Notice>
        ) : (
          <><ButtonLink href={next.href}>{next.label}</ButtonLink><Button variant="ghost" onClick={() => setDiffers(true)}>{t("Le code est différent", "The code is different")}</Button></>
        )}
        <p className="text-[0.95rem] text-soft">{t("Le même code prouve que les deux comptes de cette vente sont là. Il ne remplace pas une pièce d'identité.", "The same code proves that both accounts of this deal are here. It does not replace an ID.")}</p>
      </div>
    </>
  );
}
