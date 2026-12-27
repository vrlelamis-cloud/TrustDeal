import type { ReactNode } from "react";
/** Rejoué à chaque changement de page : une arrivée brève, une seule fois. */
export default function Template({ children }: { children: ReactNode }) { return <div className="enter">{children}</div>; }
