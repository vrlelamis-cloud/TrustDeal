import { useId } from "react";
import { Coin, Defs, Half } from "./shield-art";

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const id = "l" + useId().replace(/\W/g, "");
  return (
    <svg width={size} height={size} viewBox="-1 1 102 102" className={className} aria-hidden="true">
      <Defs id={id} />
      <g transform="translate(-2.700 0)"><Half id={id} side="left" /></g>
      <g transform="translate(2.700 0)"><Half id={id} side="right" /></g>
      <Coin id={id} />
    </svg>
  );
}
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-bold tracking-tight text-ink" style={{ fontSize: size * 0.61 }}>TrustDeal</span>
    </span>
  );
}
