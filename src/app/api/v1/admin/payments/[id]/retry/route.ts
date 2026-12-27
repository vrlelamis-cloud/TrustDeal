import { userApi } from "@/server/api";
import { adminReasonSchema } from "@/lib/validation";
import { retryOutflow } from "@/server/services/admin";

export const POST = userApi({ permission: "PAYMENTS_RETRY", confirm: true, body: adminReasonSchema }, ({ user, params, body }) => retryOutflow(user, params.id, body.reason));
