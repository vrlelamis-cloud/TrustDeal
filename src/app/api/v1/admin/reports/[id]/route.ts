import { userApi } from "@/server/api";
import { adminReportSchema } from "@/lib/validation";
import { reviewReport } from "@/server/services/admin";

export const POST = userApi({ permission: "REPORTS_MANAGE", body: adminReportSchema }, ({ user, params, body }) => reviewReport(user, params.id, body.status, body.reason));
