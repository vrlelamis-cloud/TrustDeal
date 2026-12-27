import { userApi } from "@/server/api";
import { listReports } from "@/server/services/admin";

const page = (q: URLSearchParams) => Math.max(1, Math.floor(Number(q.get("page"))) || 1);
export const GET = userApi({ permission: "REPORTS_MANAGE" }, ({ query }) => listReports(page(query)));
