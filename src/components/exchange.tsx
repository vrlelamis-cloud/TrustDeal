"use client";
import { Check, LockKeyhole, Package, Store, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { useI18n } from "./i18n-provider";
import { Rosette } from "./trust-shield";

/**
 * L'échange, raconté par le défilement : l'argent va vers le vendeur, le colis vers l'acheteur, et ils se croisent au milieu.
 * Le HTML décrit la fin de la vente. GSAP n'est chargé qu'à l'approche de la section, et pose lui-même le point de départ :
 * sans script ou avec les animations réduites, tout reste visible et lisible.
 */
export function Exchange() {
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const steps = [
    { title: t("Vous êtes d'accord", "You both agree"), text: t("Le vendeur crée la vente et envoie un lien. L'acheteur lit le prix et les conditions, puis accepte.", "The seller creates the deal and sends a link. The buyer reads the price and terms, then accepts."), where: t("L'argent est chez l'acheteur", "The money is with the buyer") },
    { title: t("L'argent attend, le colis voyage", "The money waits, the parcel travels"), text: t("L'acheteur paie. Le partenaire garde la somme pendant que le vendeur expédie.", "The buyer pays. The partner holds the amount while the seller ships."), where: t("L'argent est chez le partenaire", "The money is with the partner") },
    { title: t("Vérifié, puis versé", "Checked, then paid"), text: t("L'acheteur ouvre le colis et confirme. Le versement part au vendeur. En cas de problème, un litige bloque l'argent.", "The buyer opens the parcel and confirms. The payout goes to the seller. If something is wrong, a dispute keeps the money on hold."), where: t("L'argent est chez le vendeur", "The money is with the seller") },
  ];
  useEffect(() => {
    const el = root.current;
    if (!el || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    let gone = false, undo = () => {};
    const start = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (gone) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia(el);
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const lane = el.querySelector<HTMLElement>("[data-lane]")!, stage = el.querySelector<HTMLElement>("[data-stage]")!;
        const span = () => lane.offsetWidth;
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: "[data-steps]", start: "top 72%", end: "bottom 78%", scrub: true, invalidateOnRefresh: true, onUpdate: (s) => { stage.dataset.step = String(s.progress < 0.42 ? 0 : s.progress < 0.86 ? 1 : 2); } },
        })
          .from("[data-link]", { scaleX: 0, duration: 0.6 }, 0.15)
          .fromTo("[data-coin]", { x: () => -span() }, { x: () => -span() / 2, duration: 0.4 }, 1)
          .from("[data-lock]", { scale: 0.6, autoAlpha: 0, duration: 0.12 }, 1.4)
          .from("[data-parcel]", { x: span, duration: 0.45 }, 1.5)
          .from("[data-check]", { scale: 0, duration: 0.12 }, 2.15)
          .to("[data-lock]", { autoAlpha: 0.35, duration: 0.1 }, 2.3)
          .to("[data-coin]", { x: 0, duration: 0.45 }, 2.35)
          .to({}, { duration: 0.2 }, 2.8);
        stage.dataset.step = "0"; el.dataset.live = "1";
        return () => { stage.dataset.step = "2"; delete el.dataset.live; };
      });
      void document.fonts?.ready.then(() => { if (!gone) ScrollTrigger.refresh(); });
      undo = () => mm.revert();
    };
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); void start(); } }, { rootMargin: "900px 0px" });
    seen.observe(el);
    return () => { gone = true; seen.disconnect(); undo(); };
  }, []);

  const node = "absolute top-1/2 grid size-12 -mt-6 place-items-center rounded-full bg-navy-2 text-mist lg:size-16 lg:-mt-8";
  return (
    <section ref={root} id="echange" className="band group/ex">
      <div className="mx-auto max-w-6xl px-5 pt-16 lg:px-8 lg:pt-24"><h2 className="max-w-[40rem] text-title">{t("L'argent part, le colis arrive, et le partenaire tient la somme entre les deux.", "The money leaves, the parcel arrives, and the partner holds the amount in between.")}</h2></div>
      <div className="mx-auto max-w-6xl px-5 pb-14 lg:grid lg:grid-cols-[1.2fr_1fr] lg:-mt-20 lg:gap-16 lg:px-8 lg:pb-12">
        <div className="z-10 -mx-5 bg-hero px-5 pt-6 pb-4 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-8 after:bg-linear-to-b after:from-hero after:to-transparent lg:bg-transparent lg:after:hidden tall:group-data-live/ex:sticky tall:group-data-live/ex:top-0 lg:mx-0 lg:flex lg:h-dvh lg:max-h-[52rem] lg:items-center lg:self-start lg:px-0" aria-hidden>
          <div data-stage data-step="2" className="stage relative isolate w-full overflow-hidden rounded-[1.75rem] ring-1 ring-white/15 ring-inset">
            <Rosette className="-top-24 left-1/2 -ml-60 size-120" />
            <div className="px-6 pt-5 lg:px-10 lg:pt-10">
              <p className="font-semibold text-mist lg:text-xl">{t("Où est l'argent ?", "Where is the money?")}</p>
              <div className="mt-3 grid grid-cols-3 text-[0.95rem] font-semibold lg:mt-6 lg:text-lg"><span>{t("Acheteur", "Buyer")}</span><span className="text-center">{t("Partenaire", "Partner")}</span><span className="text-right">{t("Vendeur", "Seller")}</span></div>
              <div className="relative mt-2 h-14 lg:mt-4 lg:h-20">
                <div data-lane className="absolute inset-x-6 inset-y-0 lg:inset-x-8">
                  <span className="absolute inset-x-0 top-1/2 h-0.5 bg-white/20" />
                  <span data-link className="absolute inset-x-0 top-1/2 h-0.5 origin-right bg-white/70" />
                  <span className={`${node} -left-6 lg:-left-8`}><UserRound className="size-5 lg:size-7" /></span>
                  <span className={`${node} -right-6 lg:-right-8`}><Store className="size-5 lg:size-7" /></span>
                  <span data-lock className="absolute top-1/2 left-1/2 -mt-7 -ml-7 size-14 rounded-full border-2 border-dashed border-[var(--coin)] lg:-mt-10 lg:-ml-10 lg:size-20" />
                  <span data-lock className="absolute -top-1 left-1/2 ml-5 grid size-6 place-items-center rounded-full bg-[var(--coin)] text-navy lg:ml-7 lg:size-8"><LockKeyhole className="size-3.5 lg:size-5" strokeWidth={2.6} /></span>
                  <span data-coin className="absolute top-1/2 right-0 -mt-6 -mr-6 grid size-12 place-items-center rounded-full border-[3px] border-white bg-[var(--coin)] text-lg font-bold text-navy shadow-lg lg:-mt-8 lg:-mr-8 lg:size-16 lg:text-2xl">F</span>
                </div>
              </div>
              <div className="relative mt-1 h-14 lg:mt-5 lg:h-20">
                <div className="absolute inset-x-6 inset-y-0 lg:inset-x-8">
                  <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/25" />
                  <span data-parcel className="absolute top-1/2 left-0 -mt-6 -ml-6 grid size-12 place-items-center rounded-2xl bg-white text-navy shadow-lg lg:-mt-8 lg:-ml-8 lg:size-16"><Package className="size-6 lg:size-8" />
                    <span data-check className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-confirm text-white lg:size-8"><Check className="size-4 lg:size-5" strokeWidth={3} /></span>
                  </span>
                </div>
              </div>
            </div>
            <div className="where mt-1 grid px-6 pb-4 text-lg font-semibold lg:mt-6 lg:px-10 lg:pb-9 lg:text-2xl">{steps.map((s) => <p key={s.where}>{s.where}</p>)}</div>
          </div>
        </div>
        <ol data-steps>
          {steps.map((s, k) => (
            <li key={s.title} className="flex flex-col justify-center py-9 tall:motion-safe:min-h-[62vh] lg:tall:motion-safe:min-h-[78vh]">
              <span className="amount text-lg text-mist">{k + 1}/3</span>
              <h3 className="mt-1 text-3xl lg:text-4xl">{s.title}</h3>
              <p className="mt-3 max-w-[30rem] text-lg text-mist">{s.text}</p>
              <p className="mt-3 text-lg font-semibold">{s.where}.</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
