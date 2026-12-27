import { json, userApi } from "@/server/api";
import { createTransactionSchema } from "@/lib/validation";
import { createTransaction, listTransactions, type ListFilter } from "@/server/services/transactions";

const FILTERS = ["all", "open", "closed", "sales", "purchases"];
export const GET = userApi({}, ({ user, query }) => {
  const f = query.get("filter") ?? "all";
  return listTransactions(user, (FILTERS.includes(f) ? f : "all") as ListFilter, Math.max(1, Math.floor(Number(query.get("page"))) || 1));
});
export const POST = userApi({ body: createTransactionSchema, limit: { name: "tx-create", max: 30, windowSec: 3600, by: "user" } }, async ({ user, body }) =>
  json(await createTransaction(user, body), { status: 201 }));
