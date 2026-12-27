import { userApi } from "@/server/api";
import { identitySchema } from "@/lib/validation";
import { submitIdentity } from "@/server/services/auth";

export const POST = userApi({ body: identitySchema, limit: { name: "identity", max: 5, windowSec: 86400, by: "user" } }, ({ user, body }) => submitIdentity(user, body.documentId));
