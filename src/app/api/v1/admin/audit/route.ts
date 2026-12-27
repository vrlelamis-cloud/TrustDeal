import { userApi } from "@/server/api";
import { listAudit } from "@/server/services/admin";

const page = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);
export const GET = userApi({ permission: "AUDIT_READ" }, ({ query }) => listAudit(page(query)));
