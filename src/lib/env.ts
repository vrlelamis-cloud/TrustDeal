import { createHmac } from "node:crypto";
import { z } from "zod";
import { databaseUrl } from "../../scripts/database-url.mjs";

const bool = z.enum(["true", "false"]).default("false").transform((v) => v === "true");
const optional = z.string().trim().optional().transform((v) => v || undefined);

const schema = z
  .object({
    NODE_ENV: z.string().default("development"),
    DATABASE_URL: z.string({ error: "DATABASE_URL est obligatoire" }).min(1, "DATABASE_URL est obligatoire"),
    APP_URL: z.url().default("http://localhost:3000"),
    APP_SECRET: z.string({ error: "APP_SECRET est obligatoire" }).min(32, "APP_SECRET doit contenir au moins 32 caractères"),
    PAYMENT_PROVIDER: z.string().default("sandbox"),
    PAYMENT_WEBHOOK_SECRET: z.string({ error: "PAYMENT_WEBHOOK_SECRET est obligatoire" }).min(32, "PAYMENT_WEBHOOK_SECRET doit contenir au moins 32 caractères"),
    EMAIL_PROVIDER: z.enum(["sandbox", "smtp"]).default("sandbox"),
    SMTP_URL: optional,
    EMAIL_FROM: z.string().default("TrustDeal <no-reply@localhost>"),
    ALERT_EMAIL: optional,
    SMS_PROVIDER: z.enum(["none", "sandbox"]).default("none"),
    CRON_SECRET: optional,
    TRUST_PROXY: bool,
    CLIENT_IP_HEADER: optional,
  })
  .superRefine((v, ctx) => {
    if (v.EMAIL_PROVIDER === "smtp" && !v.SMTP_URL)
      ctx.addIssue({ code: "custom", path: ["SMTP_URL"], message: "SMTP_URL est obligatoire avec EMAIL_PROVIDER=smtp" });
    // En réel, aucun simulateur ne doit pouvoir délivrer un lien ou un code.
    if (v.PAYMENT_PROVIDER !== "sandbox" && (v.EMAIL_PROVIDER === "sandbox" || v.SMS_PROVIDER === "sandbox"))
      ctx.addIssue({ code: "custom", path: ["PAYMENT_PROVIDER"], message: "Hors mode démo, email et SMS doivent aussi être réels" });
  });

export type Env = z.infer<typeof schema>;
let cached: Env | undefined;

/**
 * En démo seulement : un secret absent est dérivé de l'adresse de la base, qui contient déjà un mot de passe
 * aléatoire. Rien à recopier à la main. En réel, chaque secret doit être fourni explicitement.
 */
function withDefaults(e: NodeJS.ProcessEnv) {
  const DATABASE_URL = databaseUrl();
  const demo = (e.PAYMENT_PROVIDER || "sandbox") === "sandbox";
  const password = DATABASE_URL ? decodeURIComponent(new URL(DATABASE_URL).password) : "";
  const derived = (label: string) => (demo && password.length >= 16 ? createHmac("sha256", password).update(`trustdeal:${label}`).digest("base64url") : undefined);
  const host = e.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    ...e, DATABASE_URL,
    APP_URL: e.APP_URL || e.RENDER_EXTERNAL_URL || (host ? `https://${host}` : undefined),
    APP_SECRET: e.APP_SECRET || derived("app"),
    PAYMENT_WEBHOOK_SECRET: e.PAYMENT_WEBHOOK_SECRET || derived("webhook"),
    // Vercel réécrit lui-même cet en-tête : un visiteur ne peut pas le falsifier
    ...(e.VERCEL ? { TRUST_PROXY: "true", CLIENT_IP_HEADER: e.CLIENT_IP_HEADER || "x-real-ip" } : {}),
  };
}

/** Lu à la première utilisation (jamais à la compilation), uniquement côté serveur. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(withDefaults(process.env));
  if (!parsed.success) {
    const list = parsed.error.issues.map((i) => `- ${i.path.join(".")} : ${i.message}`).join("\n");
    throw new Error(`Configuration invalide :\n${list}`);
  }
  return (cached = parsed.data);
}

export const isDemoMode = () => env().PAYMENT_PROVIDER === "sandbox";
