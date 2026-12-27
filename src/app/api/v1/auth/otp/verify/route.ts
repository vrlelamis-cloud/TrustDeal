import { json, publicApi } from "@/server/api";
import { otpLoginSchema } from "@/lib/validation";
import { loginWithCode } from "@/server/services/auth";
import { sessionCookie } from "@/server/session";

export const POST = publicApi({ body: otpLoginSchema, limit: { name: "otp-verify-ip", max: 60, windowSec: 900 } }, async ({ body, req, ipHash, isMobileClient }) => {
  const { user, token } = await loginWithCode(body.phone, body.code, { ipHash, userAgent: req.headers.get("user-agent"), remember: body.remember });
  const data = { user: { id: user.id, firstName: user.firstName, role: user.role } };
  return isMobileClient ? json({ ...data, token }) : json(data, { headers: { "Set-Cookie": sessionCookie(token, body.remember) } });
});
