import { describe, expect, it } from "vitest";
import * as meetRoute from "@/app/api/v1/transactions/[id]/meet/route";
import { meet, MEET_SLOT, meetCode } from "@/server/services/meet";
import type { SessionUser } from "@/server/session";
import { accepted, type Actor, call, completed, makeUser, paid, shipped } from "./helpers";

const get = (id: string, as?: Actor) => call(meetRoute.GET, { as, params: { id } });
const session = (a: Actor) => ({ id: a.id }) as SessionUser;

describe("rencontre", () => {
  it("les deux comptes de la vente voient le même code au même moment, chacun dans son rôle", async () => {
    const d = await paid({ deliveryMethod: "HAND_DELIVERY" }), now = 1_800_000_000_000;
    const [b, s] = [await meet(session(d.buyer), d.id, now), await meet(session(d.seller), d.id, now + 900)];
    expect(b.codes).toEqual(s.codes);
    expect([b.role, s.role]).toEqual(["BUYER", "SELLER"]);
    expect(b.codes.every((c) => /^\d{4}$/.test(c))).toBe(true);
    expect((await get(d.id, d.buyer)).status).toBe(200);
  });
  it("le code change à chaque créneau, et le suivant est annoncé juste", async () => {
    const d = await shipped(), now = 1_800_000_000_000;
    const first = await meet(session(d.buyer), d.id, now), later = await meet(session(d.buyer), d.id, now + MEET_SLOT);
    expect(later.codes[0]).toBe(first.codes[1]);
    expect(new Set(Array.from({ length: 200 }, (_, i) => meetCode(d.id, i))).size).toBeGreaterThan(180);
    expect(meetCode(d.id, 1)).not.toBe(meetCode(crypto.randomUUID(), 1));
  });
  it("un tiers ne sait même pas que la vente existe", async () => {
    const d = await shipped();
    expect((await get(d.id, await makeUser())).status).toBe(404);
    expect((await get(d.id)).status).toBe(401);
    expect((await get("nimporte-quoi", d.buyer)).status).toBe(404);
  });
  it("fermée avant le paiement et après la réception", async () => {
    const before = await accepted(), after = await completed();
    for (const d of [before, after]) { const r = await get(d.id, d.buyer); expect([r.status, r.data.error.code]).toEqual([409, "MEET_CLOSED"]); expect(JSON.stringify(r.data)).not.toMatch(/codes/); }
  });
});
