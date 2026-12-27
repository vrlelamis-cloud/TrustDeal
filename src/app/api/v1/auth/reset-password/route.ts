import { publicApi } from "@/server/api";
import { resetSchema } from "@/lib/validation";
import { resetPassword } from "@/server/services/auth";

export const POST = publicApi({ body: resetSchema, limit: { name: "reset-ip", max: 20, windowSec: 3600 } }, ({ body, ipHash }) => resetPassword(body.token, body.password, ipHash));
