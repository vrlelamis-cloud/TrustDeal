// Client Prisma pour Cloudflare Workers : même schéma, moteur WebAssembly adapté.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
const tmp = "prisma/.cloudflare.prisma";
writeFileSync(tmp, readFileSync("prisma/schema.prisma", "utf8").replace('provider = "prisma-client"', 'provider = "prisma-client"\n  runtime  = "workerd"'));
try { execFileSync("npx", ["prisma", "generate", "--schema", tmp], { stdio: "inherit" }); } finally { rmSync(tmp, { force: true }); }
