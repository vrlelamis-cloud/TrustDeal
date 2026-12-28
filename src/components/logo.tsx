import { useId } from "react";

/** Le logo en petit : mêmes deux moitiés en S, même pièce, à plat pour rester net. La version en relief est l'icône de l'application (`public/icon.svg`). */
const LEFT = "M50 5C40 13 27 17.500 12 19V48C12 71 27 87 50 96C62 78 64 63 50 50.500C36 38 38 22 50 5Z";
const RIGHT = "M50 5C60 13 73 17.500 88 19V48C88 71 73 87 50 96C62 78 64 63 50 50.500C36 38 38 22 50 5Z";
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = "l" + useId().replace(/\W/g, "");
  return (
    <svg width={size} height={size} viewBox="-1 1 102 102" className={className} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120"><path d="M-10-10H110V110H-10z" fill="#fff" /><circle cx="50" cy="50.500" r="21.500" fill="#000" /></mask>
      <g mask={`url(#${id})`}><path d={LEFT} transform="translate(-2.800 0)" fill="var(--mark-buyer)" /><path d={RIGHT} transform="translate(2.800 0)" fill="var(--mark-seller)" /></g>
      <circle cx="50" cy="50.500" r="17.500" fill="var(--coin)" /><path d="m42.300 51.200 5.300 5.300 10-11" fill="none" stroke="var(--coin-ink)" strokeWidth="4.800" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-display font-extrabold text-ink @max-[13rem]:sr-only" style={{ fontSize: size * 0.58, letterSpacing: "-0.02em" }}>TrustDeal</span>
    </span>
  );
}
