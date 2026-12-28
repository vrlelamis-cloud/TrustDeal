"use client";
import { useRef, useState, type PointerEvent } from "react";
import { Seal } from "./seal";

const OPEN = 190; // écart de départ, dans le repère du sceau (1000 = sa largeur)

/**
 * Les deux moitiés de la vente, à rapprocher du doigt. Le geste coche la case placée dessous, et la case ferme le sceau :
 * on peut donc tout faire sans glisser. `paid` : le serveur a accepté, la pièce passe chez le vendeur.
 */
export function JoinHalves({ seed, joined, onJoin, paid }: { seed: string; joined: boolean; onJoin: () => void; paid: boolean }) {
  const [pull, setPull] = useState(0), [held, setHeld] = useState(false);
  const from = useRef({ x: 0, side: 1, scale: 1 }), box = useRef<HTMLDivElement>(null);
  const join = () => { setHeld(false); setPull(0); onJoin(); navigator.vibrate?.(18); };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (joined) return;
    const r = box.current!.getBoundingClientRect();
    from.current = { x: e.clientX, side: e.clientX < r.x + r.width / 2 ? 1 : -1, scale: 1000 / r.width };
    e.currentTarget.setPointerCapture(e.pointerId); setHeld(true);
  };
  const move = (e: PointerEvent) => {
    if (!held) return;
    const d = Math.min(OPEN, Math.max(0, (e.clientX - from.current.x) * from.current.side * from.current.scale));
    if (d > OPEN * 0.94) join(); else setPull(d); // les derniers millimètres se font tout seuls
  };
  const release = () => { if (!held) return; if (pull > OPEN * 0.7) join(); else { setHeld(false); setPull(0); } };
  return (
    <div onPointerDown={down} onPointerMove={move} onPointerUp={release} onPointerCancel={release} aria-hidden data-held={held} data-joined={joined}
      className={`halves touch-pan-y overflow-hidden py-3 select-none max-sm:-mx-4 ${joined ? "" : "cursor-grab active:cursor-grabbing"}`}>
      <div ref={box} className="mx-auto w-[min(13.5rem,54vw)]"><Seal seed={seed} lit={joined ? 4 : 3} place={paid ? "seller" : "held"} tone={paid ? "done" : "live"} gap={joined ? 0 : OPEN - pull} className="w-full" /></div>
    </div>
  );
}
