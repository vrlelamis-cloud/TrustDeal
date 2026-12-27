import { publicApi } from "@/server/api";
import { tokenSchema } from "@/lib/validation";
import { verifyEmail } from "@/server/services/auth";

export const POST = publicApi({ body: tokenSchema, limit: { name: "verify-ip", max: 30, windowSec: 3600 } }, ({ body }) => verifyEmail(body.token));
