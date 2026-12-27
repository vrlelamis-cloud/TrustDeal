/** Deux moitiés qui s'emboîtent (acheteur, vendeur) forment un bouclier ; la pièce est tenue au centre. */
const SHIELD = "M24 3.5 41 9.2v13.6c0 10.4-6.9 17.8-17 21.7C13.900 40.600 7 33.200 7 22.800V9.200Z";
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d={SHIELD} fill="#1456D9" stroke="#1456D9" strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 3.500 41 9.200v13.600c0 10.400-6.900 17.800-17 21.700V34a10 10 0 0 0 0-10.500 10 10 0 0 1 0-10.500Z" fill="#16A34A" stroke="#16A34A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 2v11a10 10 0 0 0 0 10.500 10 10 0 0 1 0 10.500v12" fill="none" stroke="#fff" strokeWidth="2.600" />
      <circle cx="24" cy="23.500" r="6.600" fill="#fff" />
      <path d="m21 23.600 2.200 2.200 4-4.500" fill="none" stroke="#102A56" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo({ size = 32, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className={`font-display font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`} style={{ fontSize: size * 0.68 }}>TrustDeal</span>
    </span>
  );
}
