import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { isDemoMode } from "@/lib/env";
import { formatXaf } from "@/lib/format";
import { COIN_X, RIM, sealArt, SOCKET } from "@/lib/seal";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
const INK = "#0b1733", BLUE = "#1a44b8", GREEN = "#0d6431";

const font = (name: string) => readFile(join(process.cwd(), "src/fonts", name));

/** Même dessin que `Seal`, écrit en texte : le moteur d'image ne lit pas les composants. */
function art(seed: string, here: boolean) {
  const a = sealArt(seed), s = 0.56, x = 600 - 500 * s, y = 315 - 500 * s; // sceau de 560 px au centre
  const strands = (r: (typeof a.rings)[number]) => Array.from({ length: r.strands }, (_, j) => `<path d="${r.d}" transform="rotate(${(j * r.turn).toFixed(2)} 500 500)"/>`).join("");
  const plate = (side: "l" | "r", ink: string, edge: string, dx: number) => `<g transform="translate(${dx} 0)"><g clip-path="url(#${side})" transform="translate(0 12)"><circle cx="500" cy="500" r="${RIM}" fill="${edge}"/></g><g clip-path="url(#${side})"><circle cx="500" cy="500" r="${RIM}" fill="#fff" stroke="${ink}" stroke-width="4"/><g fill="none" stroke="${ink}" stroke-width="2.6">${a.rings.map(strands).join("")}</g><circle cx="500" cy="500" r="${SOCKET}" fill="#eef2ef" stroke="${ink}" stroke-width="4"/></g></g>`;
  const gap = here ? 0 : 44;
  const left = here ? plate("l", BLUE, "#12389c", 0) : `<g transform="translate(${-gap} 0)" fill="none" stroke="${BLUE}" stroke-width="9" stroke-dasharray="24 18"><g clip-path="url(#l)"><circle cx="500" cy="500" r="${RIM}"/><circle cx="500" cy="500" r="${SOCKET}"/></g><g clip-path="url(#d)"><path d="${a.cut}"/></g></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><clipPath id="l"><path d="${a.left}"/></clipPath><clipPath id="r"><path d="${a.right}"/></clipPath><clipPath id="d"><circle cx="500" cy="500" r="${RIM}"/></clipPath></defs><rect width="1200" height="630" fill="#dcefe2"/><g transform="translate(${x} ${y}) scale(${s})"><path d="${a.ground}" fill="#dfe9f8"/>${left}${plate("r", GREEN, "#0b5a2e", gap)}<g transform="translate(${here ? 0 : COIN_X.buyer - 500 - gap} 0)"><circle cx="500" cy="500" r="166" fill="${here ? "#eef2ef" : "#dfe9f8"}"/><circle cx="500" cy="500" r="150" fill="#f0b93a"/><circle cx="500" cy="500" r="120" fill="none" stroke="#7a4b03" stroke-opacity=".7" stroke-width="4"/><path d="M467 566V438h74M467 501h60" fill="none" stroke="#4a2e02" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/></g></g></svg>`;
}

/** Image montrée par WhatsApp avec un lien. Avec une vente : la moitié du vendeur est gravée, celle de l'acheteur reste à prendre. Sinon : le sceau fermé. */
export async function previewImage(deal: { reference: string; product: string; priceXaf: number } | null) {
  const [titre, texte] = await Promise.all([font("titre-apercu.ttf"), font("texte-apercu.ttf")]);
  const picture = `data:image/svg+xml;base64,${Buffer.from(art(deal?.reference ?? "TrustDeal", !deal)).toString("base64")}`;
  const product = deal ? (deal.product.length > 44 ? `${deal.product.slice(0, 43)}…` : deal.product) : "";
  const big = { fontFamily: "Titre", lineHeight: 1.08, letterSpacing: "-0.02em" } as const;
  const img = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Texte", color: INK }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={picture} width={1200} height={630} alt="" style={{ position: "absolute", inset: 0 }} />
        <div style={{ position: "absolute", left: 44, top: 44, width: 230, display: "flex", ...big, fontSize: 34 }}>TrustDeal</div>
        <div style={{ position: "absolute", left: 44, bottom: 44, width: 250, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", ...big, fontSize: 46, color: BLUE }}>{deal ? "Il manque ta moitié" : "L'acheteur vérifie."}</div>
        </div>
        <div style={{ position: "absolute", right: 44, top: 44, width: 250, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
          <div style={{ display: "flex", ...big, fontSize: product.length > 26 ? 32 : 40, justifyContent: "flex-end" }}>{product}</div>
        </div>
        <div style={{ position: "absolute", right: 44, bottom: 44, width: 290, display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
          <div style={{ display: "flex", ...big, fontSize: deal ? 42 : 46, color: GREEN }}>{deal ? formatXaf(deal.priceXaf).replace(/[\u202f\u00a0]/g, "\u00a0") : "Le vendeur est payé."}</div>
          {isDemoMode() && <div style={{ display: "flex", marginTop: 10, fontSize: 22 }}>Démo, sans argent réel</div>}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Titre", data: titre, weight: 800 }, { name: "Texte", data: texte, weight: 500 }] },
  );
  // JPEG : trois fois plus léger que le PNG pour ce dessin, donc affiché par WhatsApp même avec un réseau lent
  const { default: sharp } = await import("sharp");
  const jpeg = await sharp(Buffer.from(await img.arrayBuffer())).jpeg({ quality: 82, chromaSubsampling: "4:4:4" }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=3600" } });
}
