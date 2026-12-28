"use client";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "./i18n-provider";
import { MeetHalf } from "./meet-half";

/** Le mode Rencontre, montré en vrai : les deux écrans se rejoignent une fois, les anneaux tournent ensemble puis s'arrêtent. */
export function TwoPhones() {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); o.disconnect(); } }, { threshold: 0.45 });
    if (root.current) o.observe(root.current);
    return () => o.disconnect();
  }, []);
  const phone = (side: "BUYER" | "SELLER", who: string) => {
    const buyer = side === "BUYER";
    return (
      <div className={`phone ${buyer ? "from-left" : "from-right"} flex aspect-[10/19.5] w-[44vw] max-w-[13.5rem] flex-col overflow-hidden rounded-[1.6rem] border-[5px] border-ink bg-page dark:border-field`}>
        <div className="px-3.5 pt-4"><p className={`text-sm font-semibold sm:text-base ${buyer ? "text-buyer-ink" : "text-safe-ink"}`}>{who}</p><p className="amount mt-1 flex gap-[0.28em] text-3xl leading-none sm:text-[2.6rem]">{[..."4821"].map((c, i) => <span key={i}>{c}</span>)}</p></div>
        <MeetHalf seed="rencontre" side={side} ringClass="meet-ring" className={`mt-auto mb-6 w-[64%] ${buyer ? "ml-auto" : ""}`} />
      </div>
    );
  };
  return (
    <section className="overflow-hidden border-y border-line bg-surface">
      <div className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 px-5 py-16 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:py-24">
        <div ref={root} className="flex justify-center" data-seen={seen} aria-hidden>{phone("BUYER", t("Acheteur", "Buyer"))}{phone("SELLER", t("Vendeur", "Seller"))}</div>
        <div className="max-lg:row-start-1">
          <h2 className="text-title">{t("Vous vous voyez ? Mettez vos téléphones côte à côte.", "Meeting in person? Put your phones side by side.")}</h2>
          <p className="mt-4 max-w-[32rem] text-lg text-soft">{t("Chaque écran montre une moitié du sceau et le même code, qui change toutes les 30 secondes. Si le cercle ne se reforme pas, ce n'est pas la bonne personne.", "Each screen shows one half of the seal and the same code, which changes every 30 seconds. If the circle does not come together, it is not the right person.")}</p>
          <p className="mt-3 max-w-[32rem] text-soft">{t("Le code prouve que les deux comptes de la vente sont là. Il ne remplace pas une pièce d'identité.", "The code proves that both accounts of the deal are present. It does not replace an ID.")}</p>
        </div>
      </div>
    </section>
  );
}
