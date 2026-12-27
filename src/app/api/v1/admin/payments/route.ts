import { userApi } from "@/server/api";
import { listPayments } from "@/server/services/admin";

const page = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);
export const GET = userApi({ permission: "PAYMENTS_READ" }, ({ query }) => listPayments(page(query)));
