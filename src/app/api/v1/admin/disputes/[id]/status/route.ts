import { userApi } from "@/server/api";
import { adminDisputeStatusSchema } from "@/lib/validation";
import { adminSetStatus } from "@/server/services/disputes";

export const POST = userApi({ permission: "DISPUTES_MANAGE", body: adminDisputeStatusSchema }, ({ user, params, body }) => adminSetStatus(user, params.id, body.status, body.message));
