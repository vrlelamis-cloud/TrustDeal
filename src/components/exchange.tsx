"use client";
import { useEffect, useRef } from "react";
import { useI18n } from "./i18n-provider";
import { CoinArt, Seal } from "./seal";

/** Colis dessiné au trait, comme le reste du sceau. */
export const Parcel = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="var(--plate)" stroke="var(--safe-ink)" strokeWidth="2.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M50 8 90 27v43L50 92 10 70V27z" /><path d="m10 27 40 20 40-20M50 47v45" fill="none" /><path d="m30 17.500 40 19.500v15l-9 5V42L21 22z" fill="var(--safe-soft)" /><path d="M18 60v7l12 6.500v-7zM18 52l7 3.700" fill="none" />
  </svg>
);

/**
 * L'échange, raconté par le défilement : les deux moitiés s'écartent, l'argent et le colis se croisent entre elles, puis le sceau se ferme.
 * Le HTML décrit la fin de la vente. GSAP n'est chargé qu'à l'approche de la section, et pose lui-même le point de départ :
 * sans script, avec les animations réduites ou si la page s'ouvre déjà ici, tout reste visible et lisible.
 */
export function Exchange() {
  const { t, direct } = useI18n();
  const root = useRef<HTMLElement>(null);
  const steps = direct ? [
    { title: t("Vous êtes d'accord", "You both agree"), text: t("Le vendeur crée la vente et envoie un lien. L'acheteur lit le prix et les conditions, puis accepte. Tout reste écrit.", "The seller creates the deal and sends a link. The buyer reads the price and terms, then accepts. It all stays in writing."), where: t("L'argent est chez l'acheteur", "The money is with the buyer") },
    { title: t("Le produit arrive d'abord", "The item comes first"), text: t("L'acheteur reçoit le produit et le vérifie. Il ne paie rien avant.", "The buyer receives the item and checks it. They pay nothing before."), where: t("L'argent est encore chez l'acheteur", "The money is still with the buyer") },
    { title: t("Vérifié, puis payé", "Checked, then paid"), text: t("L'acheteur paie le vendeur directement. Le vendeur confirme avoir reçu l'argent, et chacun garde la trace de la vente.", "The buyer pays the seller directly. The seller confirms the money arrived, and both keep a record of the deal."), where: t("L'argent est chez le vendeur", "The money is with the seller") },
  ] : [
    { title: t("Vous êtes d'accord", "You both agree"), text: t("Le vendeur crée la vente et envoie un lien. L'acheteur lit le prix et les conditions, puis accepte.", "The seller creates the deal and sends a link. The buyer reads the price and terms, then accepts."), where: t("L'argent est chez l'acheteur", "The money is with the buyer") },
    { title: t("L'argent attend, le colis voyage", "The money waits, the parcel travels"), text: t("L'acheteur paie. Le partenaire garde la somme pendant que le vendeur expédie.", "The buyer pays. The partner holds the amount while the seller ships."), where: t("L'argent est chez le partenaire", "The money is with the partner") },
    { title: t("Vérifié, puis versé", "Checked, then paid"), text: t("L'acheteur ouvre le colis et confirme. Le versement part au vendeur. En cas de problème, un litige bloque l'argent.", "The buyer opens the parcel and confirms. The payout goes to the seller. If something is wrong, a dispute keeps the money on hold."), where: t("L'argent est chez le vendeur", "The money is with the seller") },
  ];
  useEffect(() => {
    const el = root.current;
    if (!el || !matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 30rem)").matches) return;
    let gone = false, undo = () => {};
    const start = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (gone || el.getBoundingClientRect().top < innerHeight * 0.3) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia(el);
      mm.add("(prefers-reduced-motion: no-preference) and (min-height: 30rem)", () => {
        const stage = el.querySelector<HTMLElement>("[data-stage]")!, seal = el.querySelector<HTMLElement>("[data-seal]")!;
        el.dataset.live = "1";
        // Mesures relues à chaque changement de taille : écart des moitiés, bord de l'écran, place des objets sur leur moitié
        const D = () => seal.offsetWidth, apart = () => Math.max(D() * 0.24, stage.offsetWidth / 2 - D() / 2 - 24);
        const far = () => Math.min(apart() + D() * 0.33, stage.offsetWidth / 2 - D() * 0.17 - 6), near = () => D() * 0.335;
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: "[data-steps]", start: "top 74%", end: "bottom 82%", scrub: true, invalidateOnRefresh: true,
            // La phrase change à mi-chemin de la pièce : elle nomme toujours la personne la plus proche
            onUpdate: ({ progress: p }) => { stage.dataset.step = String(p < 0.24 ? 0 : p < 0.7 ? 1 : 2); stage.dataset.rings = String(p < 0.03 ? 0 : p < 0.3 ? 1 : p < 0.45 ? 2 : p < 0.7 ? 3 : 4); },
          },
        })
          .fromTo("[data-half=left]", { x: () => -apart() }, { x: 0, duration: 1, immediateRender: true }, 4.2)
          .fromTo("[data-half=right]", { x: apart }, { x: 0, duration: 1, immediateRender: true }, 4.2)
          // La pièce et le colis se mesurent depuis leur place finale, sur la moitié de la personne qui les reçoit
          .fromTo("[data-coin]", { x: () => -far() - near(), y: () => (direct ? -D() * 0.17 : 0) }, { x: () => (direct ? -far() - near() : -near()), duration: 0.8 }, 0.9)
          .fromTo("[data-parcel]", { x: () => far() + near() }, { x: () => near() - far(), duration: 1.3 }, 1.9)
          .to("[data-parcel]", { y: () => D() * 0.29, duration: 0.65, ease: "sine.out" }, 1.9)
          .to("[data-parcel]", { y: () => (direct ? D() * 0.17 : 0), duration: 0.65, ease: "sine.in" }, 2.55)
          .from("[data-check]", { scale: 0, duration: 0.15 }, 3.3)
          .to("[data-coin]", { x: () => far() - near(), duration: 0.65 }, 3.5)
          .to("[data-place]", { autoAlpha: 0, duration: 0.2 }, 3.6)
          .to("[data-coin], [data-parcel]", { x: 0, y: 0, duration: 1 }, 4.2)
          .from("[data-seam]", { autoAlpha: 0, duration: 0.2 }, 5.1)
          .to({}, { duration: 0.25 });
        stage.dataset.step = "0"; stage.dataset.rings = "0";
        return () => { stage.dataset.step = "2"; stage.dataset.rings = "4"; delete el.dataset.live; };
      });
      void document.fonts?.ready.then(() => { if (!gone) ScrollTrigger.refresh(); });
      undo = () => mm.revert();
    };
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); void start(); } }, { rootMargin: "900px 0px" });
    seen.observe(el);
    return () => { gone = true; seen.disconnect(); undo(); };
  }, [direct]);

  const object = "absolute top-1/2 left-1/2 will-change-transform";
  return (
    <section ref={root} id="echange" className="lamp group/ex relative bg-page text-ink">
      <div className="mx-auto max-w-6xl px-5 pt-16 lg:px-8 lg:pt-24"><h2 className="max-w-[44rem] text-title">{direct ? t("Le produit d'abord, l'argent ensuite.", "The item first, the money next.") : t("L'argent et le colis se croisent. Le partenaire tient la somme entre les deux.", "The money and the parcel cross paths. The partner holds the amount in between.")}</h2></div>
      <div data-stage data-step="2" data-rings="4" aria-hidden className="stage z-10 mt-4 overflow-hidden bg-page group-data-live/ex:sticky group-data-live/ex:top-0">
        <div className="flex h-[min(46svh,25rem)] items-center justify-center lg:h-[min(56svh,34rem)]">
          <div data-seal className="relative aspect-square h-[86%] max-w-[82vw]">
            <div data-half="left" className="absolute inset-0 will-change-transform"><Seal seed="50000" only="left" className="size-full" /></div>
            <div data-half="right" className="absolute inset-0 will-change-transform"><Seal seed="50000" only="right" className="size-full" /></div>
            <span data-place className={`${direct ? "hidden" : ""} invisible absolute inset-[33%] rounded-full border-2 border-dashed border-field group-data-live/ex:visible`} />
            <div data-seam className="absolute inset-0"><Seal seed="50000" only="seam" tone="done" className="size-full" /></div>
            <div className="absolute inset-0 -translate-x-[33.500%]"><div data-parcel className={`${object} size-[25%]`}><div className="absolute inset-0 -translate-1/2"><Parcel className="size-full" /><svg data-check viewBox="0 0 24 24" className="absolute -top-[6%] -right-[6%] size-[44%]"><circle cx="12" cy="12" r="11" fill="var(--safe)" /><path d="m7 12.500 3.400 3.400L17 9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" /></svg></div></div></div>
            <div className="absolute inset-0 translate-x-[33.500%]"><div data-coin className={`${object} size-[30%]`}><svg viewBox="345 345 310 310" className="absolute inset-0 size-full -translate-1/2"><CoinArt /></svg></div></div>
          </div>
        </div>
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-line px-5 py-3 lg:px-8 lg:text-lg">
          <span className="text-buyer-ink">{t("Acheteur", "Buyer")}</span><span className="where grid text-center font-semibold">{steps.map((s) => <span key={s.where}>{s.where}</span>)}</span><span className="text-right text-safe-ink">{t("Vendeur", "Seller")}</span>
        </div>
      </div>
      <ol data-steps className="mx-auto max-w-6xl px-5 pb-16 lg:grid-cols-3 lg:gap-12 lg:px-8 lg:pb-24 lg:not-group-data-live/ex:grid">
        {steps.map((s, k) => (
          <li key={s.title} className="flex flex-col justify-center py-8 group-data-live/ex:min-h-[56svh] lg:justify-start lg:group-data-live/ex:mx-auto lg:group-data-live/ex:max-w-[38rem] lg:group-data-live/ex:justify-center">
            <h3 className="text-3xl lg:group-data-live/ex:text-5xl"><span className="amount mr-3 text-soft">{k + 1}</span>{s.title}</h3>
            <p className="mt-3 max-w-[34rem] text-lg text-soft lg:group-data-live/ex:text-xl">{s.text}</p>
            {/* Avec la scène fixe, la même phrase est déjà écrite sous le sceau */}
            <p className="mt-3 text-lg font-semibold group-data-live/ex:sr-only">{s.where}.</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
