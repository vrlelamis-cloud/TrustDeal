import { userApi } from "@/server/api";
import { adminReasonSchema } from "@/lib/validation";
import { setSuspended } from "@/server/services/admin";

export const POST = userApi({ permission: "USERS_SUSPEND", confirm: true, body: adminReasonSchema }, ({ user, params, body }) => setSuspended(user, params.id, false, body.reason));
