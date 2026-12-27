import { userApi } from "@/server/api";
import { listUsers } from "@/server/services/admin";

const page = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);
export const GET = userApi({ permission: "USERS_READ" }, ({ query }) => listUsers(query.get("q")?.slice(0, 80) ?? "", page(query)));
