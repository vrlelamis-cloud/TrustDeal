import { execFileSync } from "node:child_process";
import pg from "pg";

export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://trustdeal:trustdeal@localhost:5432/trustdeal_test";
  // Garde-fou : la base est vidée, on refuse tout nom qui ne contient pas « test »
  if (!new URL(url).pathname.includes("test")) throw new Error("TEST_DATABASE_URL doit viser une base dont le nom contient « test »");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  await c.end();
  execFileSync("node", ["scripts/migrate.mjs"], { env: { ...process.env, DATABASE_URL: url }, stdio: "inherit" });
}
