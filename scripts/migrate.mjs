// Applique prisma/migrations sans le moteur binaire de Prisma.
// Utile là où ce binaire n'est pas disponible (Termux, réseau restreint).
// Écrit dans la table _prisma_migrations au même format que `prisma migrate deploy` :
// les deux commandes sont interchangeables.
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { databaseUrl } from "./database-url.mjs";

const dir = join(import.meta.dirname, "..", "prisma", "migrations");
const url = databaseUrl(true);
if (!url) {
  console.error("DATABASE_URL est absent. Copie .env.example vers .env et complète-le.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  // Un seul déploiement migre à la fois
  await client.query("SELECT pg_advisory_lock(72707369)");
  await client.query(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY, "checksum" VARCHAR(64) NOT NULL, "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL, "logs" TEXT, "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(), "applied_steps_count" INTEGER NOT NULL DEFAULT 0)`);
  const { rows } = await client.query(
    `SELECT migration_name, checksum, finished_at FROM "_prisma_migrations" WHERE rolled_back_at IS NULL`,
  );
  const known = new Map(rows.map((r) => [r.migration_name, r]));
  let applied = 0;
  for (const name of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    const sql = readFileSync(join(dir, name, "migration.sql"), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const row = known.get(name);
    if (row) {
      if (!row.finished_at) throw new Error(`La migration ${name} a échoué auparavant. À corriger à la main.`);
      if (row.checksum !== checksum) throw new Error(`La migration ${name} a été modifiée après application.`);
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        `INSERT INTO "_prisma_migrations" (id, checksum, migration_name, finished_at, applied_steps_count) VALUES ($1,$2,$3,now(),1)`,
        [randomUUID(), checksum, name],
      );
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw new Error(`Échec de ${name} : ${e.message}`);
    }
    console.log(`Appliquée : ${name}`);
    applied++;
  }
  console.log(applied ? `${applied} migration(s) appliquée(s).` : "Base déjà à jour.");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
