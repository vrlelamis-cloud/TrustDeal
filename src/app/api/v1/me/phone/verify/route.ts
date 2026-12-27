import { userApi } from "@/server/api";
import { otpSchema } from "@/lib/validation";
import { verifyPhone } from "@/server/services/auth";

export const POST = userApi({ body: otpSchema }, ({ user, body }) => verifyPhone(user, body.phone, body.code));
