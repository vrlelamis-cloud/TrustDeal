import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { databaseUrl } from "../scripts/database-url.mjs";
const base = { NODE_ENV: "production", PAYMENT_PROVIDER: "", EMAIL_PROVIDER: "sandbox", SMS_PROVIDER: "none", APP_URL: "", RENDER_EXTERNAL_URL: "", APP_SECRET: "", PAYMENT_WEBHOOK_SECRET: "", DATABASE_URL: "" };
const supa = "postgres://postgres.abc:un-mot-de-passe-long-123@aws-0-eu-west-3.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x";
beforeEach(() => { vi.resetModules(); for (const [k, v] of Object.entries(base)) vi.stubEnv(k, v); });
afterEach(() => vi.unstubAllEnvs());
const load = async () => (await import("@/lib/env")).env();

describe("configuration", () => {
  it("Vercel + Supabase : tout est déduit, avec deux secrets différents", async () => {
    vi.stubEnv("VERCEL", "1"); vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "exemple.vercel.app"); vi.stubEnv("POSTGRES_URL", supa); vi.stubEnv("PAYMENT_PROVIDER", "sandbox");
    const e = await load();
    expect(e).toMatchObject({ APP_URL: "https://exemple.vercel.app", TRUST_PROXY: true, CLIENT_IP_HEADER: "x-real-ip" });
    expect(e.APP_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(e.APP_SECRET).not.toBe(e.PAYMENT_WEBHOOK_SECRET);
    expect(databaseUrl()).toContain("sslmode=require&uselibpqcompat=true");
  });
  it("en réel, aucun secret n'est déduit", async () => {
    vi.stubEnv("POSTGRES_URL", supa); vi.stubEnv("PAYMENT_PROVIDER", "partenaire"); vi.stubEnv("EMAIL_PROVIDER", "smtp"); vi.stubEnv("SMTP_URL", "smtp://x");
    await expect(load()).rejects.toThrow(/APP_SECRET/);
  });
  it("version officielle : exige un contact, un éditeur et de vrais emails", async () => {
    vi.stubEnv("POSTGRES_URL", supa); vi.stubEnv("PAYMENT_PROVIDER", "direct"); vi.stubEnv("CONTACT_EMAIL", ""); vi.stubEnv("PUBLISHER", "");
    await expect(load()).rejects.toThrow(/email et SMS[\s\S]*CONTACT_EMAIL[\s\S]*PUBLISHER/);
    vi.stubEnv("EMAIL_PROVIDER", "smtp"); vi.stubEnv("SMTP_URL", "smtp://x"); vi.stubEnv("CONTACT_EMAIL", "A@exemple.cm"); vi.stubEnv("PUBLISHER", "Test");
    expect((await load()).CONTACT_EMAIL).toBe("a@exemple.cm");
  });
  it("Netlify : trois réglages suffisent", async () => {
    vi.stubEnv("TD_HOST", "netlify"); vi.stubEnv("URL", "https://exemple.netlify.app"); vi.stubEnv("NETLIFY_DB_URL", "postgresql://u:un-mot-de-passe-long-123@db.exemple/x"); vi.stubEnv("EMAIL_PROVIDER", "");
    vi.stubEnv("GMAIL_USER", "equipe@gmail.com"); vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop"); vi.stubEnv("PUBLISHER", "Test");
    expect(await load()).toMatchObject({ PAYMENT_PROVIDER: "direct", EMAIL_PROVIDER: "smtp", CONTACT_EMAIL: "equipe@gmail.com", APP_URL: "https://exemple.netlify.app", CLIENT_IP_HEADER: "x-nf-client-connection-ip", SMTP_URL: "smtps://equipe%40gmail.com:abcdefghijklmnop@smtp.gmail.com:465" });
  });
  it("mot de passe de base trop court : aucun secret déduit", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://a:court@localhost/x"); vi.stubEnv("PAYMENT_PROVIDER", "sandbox");
    await expect(load()).rejects.toThrow(/APP_SECRET/);
  });
});
