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
    // Adresse publique où écrire à l'équipe, et propriétaire du compte administrateur
    CONTACT_EMAIL: optional.transform((v) => v?.toLowerCase()),
    PUBLISHER: optional,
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
    if (v.PAYMENT_PROVIDER === "direct" && !(v.CONTACT_EMAIL && z.email().safeParse(v.CONTACT_EMAIL).success))
      ctx.addIssue({ code: "custom", path: ["CONTACT_EMAIL"], message: "CONTACT_EMAIL est obligatoire en version officielle : une vraie adresse, affichée aux utilisateurs" });
    if (v.PAYMENT_PROVIDER === "direct" && !v.PUBLISHER)
      ctx.addIssue({ code: "custom", path: ["PUBLISHER"], message: "PUBLISHER est obligatoire en version officielle : le nom de la personne ou de l'entreprise qui édite le site" });
  });

export type Env = z.infer<typeof schema>;
let cached: Env | undefined;

/**
 * Démo et paiement direct : un secret absent est dérivé du mot de passe aléatoire de la base (HMAC). Rien à recopier à la main.
 * Dès qu'un prestataire touche à de l'argent, chaque secret doit être fourni explicitement.
 */
function withDefaults(e: NodeJS.ProcessEnv) {
  const DATABASE_URL = databaseUrl();
  const PAYMENT_PROVIDER = e.PAYMENT_PROVIDER || (process.env.TD_HOST === "netlify" ? "direct" : "sandbox");
  const moneyless = ["sandbox", "direct"].includes(PAYMENT_PROVIDER);
  const password = DATABASE_URL ? decodeURIComponent(new URL(DATABASE_URL).password) : "";
  const derived = (label: string) => (moneyless && password.length >= 16 ? createHmac("sha256", password).update(`trustdeal:${label}`).digest("base64url") : undefined);
  const host = e.VERCEL_PROJECT_PRODUCTION_URL;
  // Netlify : version officielle par défaut. TD_HOST est écrit à la compilation (next.config.ts), car NETLIFY n'existe pas toujours à l'exécution.
  const netlify = process.env.TD_HOST === "netlify", gmail = e.GMAIL_USER?.trim();
  const mail = gmail && e.GMAIL_APP_PASSWORD ? {
    EMAIL_PROVIDER: e.EMAIL_PROVIDER || "smtp", EMAIL_FROM: e.EMAIL_FROM || `TrustDeal <${gmail}>`, CONTACT_EMAIL: e.CONTACT_EMAIL || gmail,
    // Google affiche le mot de passe d'application avec des espaces
    SMTP_URL: e.SMTP_URL || `smtps://${encodeURIComponent(gmail)}:${encodeURIComponent(e.GMAIL_APP_PASSWORD.replace(/\s/g, ""))}@smtp.gmail.com:465`,
  } : {};
  return {
    ...e, ...mail, DATABASE_URL, PAYMENT_PROVIDER,
    APP_URL: e.APP_URL || e.RENDER_EXTERNAL_URL || (host ? `https://${host}` : netlify ? e.URL : undefined),
    APP_SECRET: e.APP_SECRET || derived("app"),
    PAYMENT_WEBHOOK_SECRET: e.PAYMENT_WEBHOOK_SECRET || derived("webhook"),
    // Vercel réécrit lui-même cet en-tête : un visiteur ne peut pas le falsifier
    ...(netlify ? { TRUST_PROXY: "true", CLIENT_IP_HEADER: e.CLIENT_IP_HEADER || "x-nf-client-connection-ip" } : {}),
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

/** Version officielle sans argent gardé : l'acheteur paie le vendeur lui-même. */
export const isDirectMode = () => env().PAYMENT_PROVIDER === "direct";
export const isDemoMode = () => env().PAYMENT_PROVIDER === "sandbox";
