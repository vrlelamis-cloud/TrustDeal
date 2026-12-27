import { json, publicApi } from "@/server/api";
import { loginSchema } from "@/lib/validation";
import { login } from "@/server/services/auth";
import { sessionCookie } from "@/server/session";

export const POST = publicApi({ body: loginSchema, limit: { name: "login-ip", max: 200, windowSec: 900 } }, async ({ body, req, ipHash, isMobileClient }) => {
  const { user, token } = await login(body.email, body.password, { ipHash, userAgent: req.headers.get("user-agent"), remember: body.remember });
  const data = { user: { id: user.id, firstName: user.firstName, role: user.role } };
  return isMobileClient ? json({ ...data, token }) : json(data, { headers: { "Set-Cookie": sessionCookie(token, body.remember) } });
});
