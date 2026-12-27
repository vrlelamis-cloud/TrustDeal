import { userApi } from "@/server/api";
import { listAllDisputes } from "@/server/services/admin";

const page = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);
export const GET = userApi({ permission: "DISPUTES_MANAGE" }, ({ query }) => listAllDisputes(page(query)));
