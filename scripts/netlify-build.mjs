// Compilation sur Netlify : vérifie les réglages, prépare la base (site public seulement), puis l'application.
import { execSync } from "node:child_process";
import { databaseUrl } from "./database-url.mjs";
const run = (c, env = {}) => execSync(c, { stdio: "inherit", env: { ...process.env, ...env } });
if (process.env.CONTEXT === "production") {
  const missing = ["GMAIL_USER", "GMAIL_APP_PASSWORD", "PUBLISHER"].filter((k) => !process.env[k]);
  if (missing.length && !process.env.SMTP_URL) { console.error(`Réglages manquants dans Netlify : ${missing.join(", ")}. Voir docs/MISE-EN-LIGNE.md`); process.exit(1); }
  const url = databaseUrl(true);
  if (!url) { console.error("Base absente : crée la base dans Netlify (onglet Database), puis relance."); process.exit(1); }
  run("node scripts/migrate.mjs", { DATABASE_URL: url });
}
run("npx prisma generate");
run("npx next build", { NETLIFY: "true" }); // choisit la version officielle, voir next.config.ts
