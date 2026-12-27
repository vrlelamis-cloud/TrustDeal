import { userApi } from "@/server/api";
import { adminIdentitySchema } from "@/lib/validation";
import { reviewIdentity } from "@/server/services/auth";

export const POST = userApi({ permission: "IDENTITY_REVIEW", body: adminIdentitySchema }, ({ user, params, body }) => reviewIdentity(user, params.id, body.decision, body.reason));
