"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { formatXaf, spaced } from "@/lib/format";
import { amountWords } from "@/lib/words";
import { useI18n } from "./i18n-provider";
import { StartDeal, useAmounts, useLimits, usePrice } from "./price";
import { Seal } from "./seal";

/** Premier écran : la page est coupée en deux comme le sceau, l'acheteur à gauche, le vendeur à droite, l'argent au milieu. */
export function Hero() {
  const { t, lang, direct } = useI18n();
  const { text, set, price, valid } = usePrice();
  const a = useAmounts(), limits = useLimits();
  const id = useId();
  const words = valid ? amountWords(price, lang) : "";
  // Les moitiés s'écartent pendant la saisie, puis se resserrent : le sceau est regravé
  const [open, setOpen] = useState(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const type = (v: string) => { set(v); setOpen(true); clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 420); };
  const size = Math.min(41, 1090 / (Math.max(words.length, 1) * 0.545));
  const figure = (label: string, value: number | undefined, tone: string, place: string) => {
    const shown = value === undefined ? "–" : formatXaf(value, lang);
    return <div className={`w-full [container-type:inline-size] wide:max-w-[21rem] ${place}`}><dt className="text-[0.95rem] text-soft wide:text-lg short:text-base">{label}</dt><dd key={shown} className={`amount enter leading-tight ${tone}`} style={{ fontSize: `min(2.25rem, ${Math.floor(1560 / Math.max(shown.length, 11)) / 10}cqi)` }}>{shown}</dd></div>;
  };
  const L = "wide:col-start-1 wide:justify-self-end wide:text-right", R = "wide:col-start-3 wide:justify-self-start wide:text-left";
  return (
    <section className="hero relative isolate overflow-hidden">
      <div className="mx-auto grid max-w-[96rem] justify-items-center px-5 pt-16 pb-8 text-center wide:min-h-[calc(100dvh-2.25rem)] short:min-h-0 short:gap-x-6 short:px-5 short:pt-14 short:pb-3 wide:grid-cols-[minmax(0,1fr)_var(--seal)_minmax(0,1fr)] wide:grid-rows-[1fr_auto_1fr_auto] wide:gap-x-12 wide:px-8 wide:pt-20 wide:pb-10">
        <h1 className="mt-1 wide:col-span-3 wide:col-start-1 wide:row-start-1 wide:mt-0 wide:grid wide:w-full wide:grid-cols-subgrid wide:self-end">
          <span className={`block text-buyer-ink ${L}`}>{t("L'acheteur vérifie.", "The buyer checks.")}</span>{" "}
          <span className={`block text-safe-ink ${R}`}>{t("Le vendeur est payé.", "The seller is paid.")}</span>
        </h1>
        <p className="mt-2 max-w-[24rem] leading-snug text-soft max-[22rem]:text-[0.9rem] wide:hidden">{direct ? t("Entre particuliers, au Cameroun. L'accord est écrit, l'acheteur paie après avoir vérifié.", "Between people, in Cameroon. The deal is in writing, the buyer pays after checking.") : t("Entre particuliers, au Cameroun. L'argent attend chez un partenaire de paiement.", "Between people, in Cameroon. The money waits with a payment partner.")}</p>
        <p className={`hidden max-w-[21rem] text-lg text-balance text-soft wide:row-start-2 wide:mt-5 wide:block short:hidden ${L}`}>{direct ? t("Tu gardes ton argent jusqu'à la remise. Tu paies quand tu as vérifié le produit.", "You keep your money until the handover. You pay once you have checked the item.") : t("Ton argent attend chez un partenaire de paiement. Il part quand tu as vérifié le produit.", "Your money waits with a payment partner. It leaves once you have checked the item.")}</p>
        <p className={`hidden max-w-[21rem] text-lg text-balance text-soft wide:row-start-2 wide:mt-5 wide:block short:hidden ${R}`}>{direct ? t("Prix et conditions sont acceptés avant que tu te déplaces. Tu confirmes quand l'argent est arrivé.", "Price and terms are accepted before you travel. You confirm once the money has arrived.") : t("Tu expédies quand le paiement est confirmé. L'argent arrive dès que l'acheteur confirme.", "You ship once the payment is confirmed. The money arrives as soon as the buyer confirms.")}</p>

        <div className="relative mt-4 aspect-square w-[var(--seal)] wide:col-start-2 wide:row-span-3 wide:row-start-1 wide:mt-0 wide:self-center">
          <Seal seed={valid ? String(price) : "vide"} dial gap={open ? 34 : 13} tone={valid ? "live" : "void"} ground intro className="absolute inset-0 -z-10 size-full">
            <path id={`${id}arc`} d="M500 691A191 191 0 1 1 500.1 691" fill="none" />
            <text className={`engraved short:hidden ${words.length > 58 ? "max-lg:hidden" : ""}`} fontSize={size} textAnchor="middle"><textPath href={`#${id}arc`} startOffset="50%">{words}</textPath></text>
          </Seal>
          <div className="price-coin absolute inset-[32.4%] short:inset-[29%] grid content-center justify-items-center rounded-full bg-coin text-navy">
            <label htmlFor={id} className="text-[0.8rem] leading-none font-semibold wide:text-base short:text-[0.8rem]">{t("Ton prix", "Your price")}</label>
            <input id={id} value={spaced(text)} onChange={(e) => type(e.target.value)} inputMode="numeric" autoComplete="off" aria-describedby={`${id}d`} aria-invalid={!valid}
              className="amount h-11 w-[92%] bg-transparent text-center outline-none wide:h-14 short:h-11" style={{ fontSize: `clamp(1rem, calc(var(--seal) * ${Math.min(0.086, 0.56 / Math.max(spaced(text).length, 1)).toFixed(3)}), 3rem)` }} />
            <span className="text-[0.8rem] leading-none font-semibold wide:text-base short:hidden">FCFA</span>
          </div>
        </div>

        <dl className="mt-1 grid w-full max-w-[27rem] grid-cols-2 wide:contents" aria-live="polite">
          {figure(t("L'acheteur paie", "The buyer pays"), a?.totalPaidXaf, "text-buyer-ink", `text-left wide:row-start-3 wide:mt-8 short:mt-3 ${L}`)}
          {figure(t("Le vendeur reçoit", "The seller receives"), a?.sellerNetXaf, "text-safe-ink", `text-right wide:row-start-3 wide:mt-8 short:mt-3 ${R}`)}
        </dl>
        <p id={`${id}d`} className={valid ? (words.length > 58 ? "text-[0.95rem] text-soft lg:sr-only short:sr-only" : "sr-only") : "mt-2 font-semibold text-alert-ink wide:col-span-3 wide:col-start-1"} role={valid ? undefined : "alert"}>{valid ? words : limits}</p>

        <div className="mt-3 grid w-full max-w-[27rem] justify-items-center wide:col-span-3 wide:col-start-1 wide:row-start-4 wide:mt-5 wide:max-w-none short:mt-2">
          <StartDeal className="min-h-14 w-full px-10 text-lg wide:w-auto short:min-h-12" />
          <p className="mt-1 hidden text-soft wide:block short:hidden">{t("Pour acheter et vendre entre particuliers au Cameroun.", "For people buying and selling in Cameroon.")} <a href="#echange" className="ml-1 inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">{t("Voir comment ça marche", "See how it works")}</a></p>
          <Link href="/connexion" className="inline-flex min-h-12 items-center px-3 font-semibold underline underline-offset-4 sm:hidden">{t("J'ai déjà un compte", "I already have an account")}</Link>
        </div>
      </div>
    </section>
  );
}
