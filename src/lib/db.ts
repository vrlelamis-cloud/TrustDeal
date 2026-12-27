import { PrismaPg } from "@prisma/adapter-pg";
import { databaseUrl } from "../../scripts/database-url.mjs";
import { cloudflareRequest } from "./cloudflare";
import { PrismaClient, Prisma } from "@/generated/prisma/client";

const g = globalThis as unknown as { __prisma?: PrismaClient };

/** Une requête trop lente est abandonnée au lieu de bloquer tout le site. */
export const QUERY_TIMEOUT = 8_000;

function create(max = Number(process.env.DATABASE_POOL ?? 10)) {
  const connectionString = cloudflareRequest()?.env.HYPERDRIVE?.connectionString ?? databaseUrl();
  if (!connectionString) throw new Error("DATABASE_URL est obligatoire");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max, query_timeout: QUERY_TIMEOUT, connectionTimeoutMillis: 10_000 }) });
}

/** Sur Workers, une connexion ne peut pas servir à deux requêtes : un client par requête. */
const perRequest = new WeakMap<object, PrismaClient>();
function client(): PrismaClient {
  const ctx = cloudflareRequest()?.ctx;
  if (!ctx) return (g.__prisma ??= create());
  let c = perRequest.get(ctx);
  if (!c) perRequest.set(ctx, (c = create(4)));
  return c;
}

/** Client créé à la première requête pour que `next build` n'exige pas de base. */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const c = client();
    const v = Reflect.get(c, prop);
    return typeof v === "function" ? v.bind(c) : v;
  },
});

export type Tx = Prisma.TransactionClient;
export const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
