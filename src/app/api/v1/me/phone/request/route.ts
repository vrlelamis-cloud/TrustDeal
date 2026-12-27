import { userApi } from "@/server/api";
import { phoneRequestSchema } from "@/lib/validation";
import { requestPhoneVerification } from "@/server/services/auth";

export const POST = userApi({ body: phoneRequestSchema }, ({ user, body }) => requestPhoneVerification(user, body.phone));
