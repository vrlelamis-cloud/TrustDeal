import { userApi } from "@/server/api";
import { adminResolveSchema } from "@/lib/validation";
import { adminResolve } from "@/server/services/disputes";

export const POST = userApi({ permission: "DISPUTES_MANAGE", confirm: true, body: adminResolveSchema }, ({ user, params, body }) => adminResolve(user, params.id, body.outcome, body.reason));
