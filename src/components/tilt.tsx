"use client";
import { useEffect, useRef, type ReactNode } from "react";
/** Incline légèrement le logo vers la souris, ou selon l'inclinaison du téléphone. Rien si les animations sont réduites. */
export function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, base: number | null = null;
    const set = (x: number, y: number) => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { el.style.transform = `perspective(700px) rotateY(${x}deg) rotateX(${y}deg)`; }); };
    const cut = (n: number, max: number) => Math.max(-max, Math.min(max, n));
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { const r = el.getBoundingClientRect(); set(cut((e.clientX - r.x - r.width / 2) / 22, 18), cut((r.y + r.height / 2 - e.clientY) / 22, 14)); } };
    const lean = (e: DeviceOrientationEvent) => { if (e.gamma === null || e.beta === null) return; base ??= e.beta; set(cut(e.gamma / 1.8, 16), cut((base - e.beta) / 1.8, 12)); };
    addEventListener("pointermove", move, { passive: true }); addEventListener("deviceorientation", lean);
    return () => { cancelAnimationFrame(frame); removeEventListener("pointermove", move); removeEventListener("deviceorientation", lean); };
  }, []);
  return <div ref={ref} className={`transition-transform duration-200 ease-out will-change-transform ${className}`}>{children}</div>;
}
