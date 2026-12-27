import { userApi } from "@/server/api";
import { listAllTransactions } from "@/server/services/admin";

const page = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);
export const GET = userApi({ permission: "TRANSACTIONS_READ" }, ({ query }) => listAllTransactions(query.get("q")?.slice(0, 80) ?? "", page(query)));
