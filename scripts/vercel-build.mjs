// Compilation sur Vercel : prépare la base (production seulement), puis l'application.
import { execSync } from "node:child_process";
import { databaseUrl } from "./database-url.mjs";
const run = (c, env = {}) => execSync(c, { stdio: "inherit", env: { ...process.env, ...env } });
run("npx prisma generate");
if (process.env.VERCEL_ENV === "production") {
  const direct = databaseUrl(true);
  if (!direct) { console.error("Base absente : relie le projet Supabase à ce projet Vercel, puis redéploie."); process.exit(1); }
  run("node scripts/migrate.mjs", { DATABASE_URL: direct });
  if ((process.env.PAYMENT_PROVIDER ?? "sandbox") === "sandbox") {
    if (process.env.SEED_DEMO_PASSWORD && process.env.SEED_ADMIN_PASSWORD) run("npx tsx prisma/seed.ts", { DATABASE_URL: direct });
    else console.log("Données de démo ignorées : SEED_DEMO_PASSWORD et SEED_ADMIN_PASSWORD ne sont pas renseignés.");
  }
}
run("npx next build");
