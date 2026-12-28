import type { PayTiming } from "@/generated/prisma/enums";
import { whereIsTheMoney } from "@/components/deal-header";
import { sealState } from "@/lib/seal";
import { DIRECT } from "@/lib/status";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TransactionStatus } from "@/generated/prisma/enums";
import { makeT } from "@/lib/i18n";
import { COIN_X, dial, SEAL, sealArt } from "@/lib/seal";
import { amountWords, numberWords } from "@/lib/words";

describe("sceau", () => {
  it("même référence, même dessin ; autre référence, autre dessin", () => {
    expect(sealArt("TD-B68W4S3WP2")).toEqual(sealArt("TD-B68W4S3WP2"));
    const seen = new Set(Array.from({ length: 400 }, (_, i) => JSON.stringify(sealArt(`TD-${i}`))));
    expect(seen.size).toBe(400);
    expect(dial("50000")).toEqual(dial("50000"));
  });
  it("tracés fermés, sans valeur folle et assez légers pour un réseau lent", () => {
    for (let i = 0; i < 200; i++) {
      const a = sealArt(`poids-${i}`);
      expect(a.rings).toHaveLength(4);
      for (const r of a.rings) { expect(r.d).toMatch(/^M\d+ \d+c[-\d ]+z$/); expect(r.d.length).toBeLessThan(5_000); expect(r.strands).toBeGreaterThan(1); }
      expect(a.rings.reduce((n, r) => n + r.d.length, 0)).toBeLessThan(13_000);
      expect(a.cut + a.left + a.ground).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
  it("la pièce ne bouge que si l'argent bouge", () => {
    expect(Object.keys(SEAL).sort()).toEqual(Object.keys(TransactionStatus).sort());
    const place = (s: TransactionStatus) => SEAL[s].place;
    expect([place("AWAITING_BUYER"), place("AWAITING_PAYMENT"), place("CANCELLED"), place("REFUNDED")]).toEqual(Array(4).fill("buyer"));
    expect([place("PAYMENT_CONFIRMED"), place("SHIPMENT_AUTHORIZED"), place("SHIPPED"), place("RECEIVED")]).toEqual(Array(4).fill("held"));
    expect([place("DISPUTED"), place("PAYOUT_CONFIRMED"), place("PAYMENT_PROCESSING")]).toEqual(["blocked", "seller", "moving"]);
    expect(COIN_X.buyer < COIN_X.moving && COIN_X.moving < COIN_X.held && COIN_X.held < COIN_X.seller).toBe(true);
  });
  it("les moitiés se rapprochent à chaque étape et ne se touchent qu'à la réception", () => {
    const way = (["AWAITING_BUYER", "AWAITING_PAYMENT", "PAYMENT_CONFIRMED", "SHIPPED", "RECEIVED"] as const).map((s) => SEAL[s].gap);
    expect(way).toEqual([...way].sort((a, b) => b - a));
    expect(Object.entries(SEAL).filter(([, s]) => s.gap === 0).map(([k]) => k).sort()).toEqual(["COMPLETED", "PAYOUT_CONFIRMED", "RECEIVED"]);
  });
});

describe("montants en toutes lettres", () => {
  it("français", () => {
    const f = (n: number) => numberWords(n, "fr");
    expect([21, 71, 80, 81, 91, 200, 201, 280].map(f)).toEqual(["vingt et un", "soixante et onze", "quatre-vingts", "quatre-vingt-un", "quatre-vingt-onze", "deux cents", "deux cent un", "deux cent quatre-vingts"]);
    expect([1000, 1999, 80_000, 200_000, 51_500, 80_000_000].map(f)).toEqual(["mille", "mille neuf cent quatre-vingt-dix-neuf", "quatre-vingt mille", "deux cent mille", "cinquante et un mille cinq cents", "quatre-vingts millions"]);
  });
  it("anglais", () => {
    const e = (n: number) => numberWords(n, "en");
    expect([21, 105, 1001, 51_500, 2_500_000].map(e)).toEqual(["twenty-one", "one hundred and five", "one thousand and one", "fifty-one thousand five hundred", "two million five hundred thousand"]);
  });
  it("francs CFA", () => {
    expect([1_000_000, 1_500_000, 50_000].map((n) => amountWords(n, "fr"))).toEqual(["un million de francs CFA", "un million cinq cent mille francs CFA", "cinquante mille francs CFA"]);
    expect(amountWords(50_000, "en")).toBe("fifty thousand CFA francs");
    expect(() => numberWords(1.5, "fr")).toThrow();
    expect(() => numberWords(-1, "fr")).toThrow();
  });
});

it("typographie : pas de signe double en début de ligne en français", () => {
  expect(makeT("fr")("Où est l'argent ? « Ici » : 3 %", "")).toBe("Où est l'argent\u00a0? «\u00a0Ici\u00a0»\u00a0: 3\u00a0%");
  expect(makeT("en")("", "Really ?")).toBe("Really ?");
});

describe("couleurs", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const block = (start: string) => { const a = css.indexOf(start); return css.slice(a, css.indexOf("\n}", a)); };
  const read = (text: string) => Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]]));
  const light = read(block(":root {")), dark = { ...light, ...read(block("@utility lamp {")) };
  const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const text: [string, string[]][] = [
    ["--ink", ["--page", "--surface", "--sunken", "--buyer-soft", "--safe-soft", "--buyer-ground", "--seller-ground"]],
    ["--soft", ["--page", "--surface", "--sunken", "--buyer-soft", "--safe-soft", "--buyer-ground", "--seller-ground"]],
    ["--buyer-ink", ["--page", "--surface", "--buyer-soft", "--buyer-ground"]], ["--safe-ink", ["--page", "--surface", "--safe-soft", "--seller-ground"]],
    ["--alert-ink", ["--page", "--surface", "--alert-soft"]], ["--wait-ink", ["--page", "--surface", "--wait-soft"]],
  ];
  it.each([["clair", light], ["sombre", dark]])("textes lisibles, thème %s", (_, c) => {
    for (const [fg, bgs] of text) for (const bg of bgs) expect(ratio(c[fg], c[bg]), `${fg} sur ${bg}`).toBeGreaterThanOrEqual(4.5);
    for (const b of ["--buyer", "--safe", "--alert"]) expect(ratio("#ffffff", c[b]), `blanc sur ${b}`).toBeGreaterThanOrEqual(4.5);
    for (const bg of ["--page", "--surface"]) expect(ratio(c["--field"], c[bg]), `bord de champ sur ${bg}`).toBeGreaterThanOrEqual(3);
    expect(ratio("#0b1733", c["--coin"])).toBeGreaterThanOrEqual(4.5);
  });
});

describe("où est l'argent, en paiement direct", () => {
  const t = (fr: string) => fr;
  it("ne dit « confirmé par le vendeur » que lorsque le vendeur a répondu oui", () => {
    const says = (s: TransactionStatus, w: PayTiming) => /vendeur, qui l'a confirmé/.test(whereIsTheMoney(s, t, w));
    for (const w of ["ON_DELIVERY", "BEFORE_SHIPPING"] as const) {
      const yes = (Object.keys(SEAL) as TransactionStatus[]).filter((s) => !["PAYMENT_CONFIRMED", "PAYOUT_CONFIRMED", "REFUNDED"].includes(s) && says(s, w));
      expect(yes).toEqual(w === "ON_DELIVERY" ? [] : ["SHIPMENT_AUTHORIZED", "SHIPPED"]);
    }
  });
  it("aucun statut direct ne place la pièce chez un partenaire", () => {
    for (const w of ["ON_DELIVERY", "BEFORE_SHIPPING"] as const) for (const s of Object.keys(DIRECT[w]) as TransactionStatus[]) expect(["held", "blocked"]).not.toContain(sealState(s, w).place);
  });
});
