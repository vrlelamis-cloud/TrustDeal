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
    // Sans mot de passe choisi, il est généré et affiché une seule fois dans ce journal, privé à l'équipe Vercel
    run("npx tsx prisma/seed.ts", { DATABASE_URL: direct });
  }
}
run("npx next build");
