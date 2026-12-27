import { describe, expect, it } from "vitest";
import { digits, spaced } from "@/lib/format";
import { dashboard } from "@/server/services/transactions";
import type { SessionUser } from "@/server/session";
import { type Actor, shipped } from "./helpers";

const session = (a: Actor) => ({ id: a.id }) as SessionUser;

describe("accueil : à toi de jouer", () => {
  it("montre à chacun seulement ce qui l'attend", async () => {
    const d = await shipped();
    expect((await dashboard(session(d.buyer))).todo.map((x) => x.id)).toEqual([d.id]);
    expect((await dashboard(session(d.seller))).todo).toEqual([]);
  });
  it("comprend les prix écrits comme au marché", () => {
    expect([digits("50k"), digits("50 000 FCFA"), digits("50.000")]).toEqual(["50000", "50000", "50000"]);
    expect(spaced("1250000")).toBe("1 250 000");
  });
});
