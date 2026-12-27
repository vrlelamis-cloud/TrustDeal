import { json, publicApi } from "@/server/api";
import { registerSchema } from "@/lib/validation";
import { register } from "@/server/services/auth";
import { sessionCookie } from "@/server/session";

export const POST = publicApi({ body: registerSchema, limit: { name: "register", max: 40, windowSec: 3600 } }, async ({ body, req, ipHash, lang, isMobileClient }) => {
  const { user, token } = await register(body, { ipHash, lang, userAgent: req.headers.get("user-agent") });
  const data = { user: { id: user.id, firstName: user.firstName } };
  // Le jeton n'est lisible que par une appli mobile ; le web reçoit un cookie HttpOnly
  return isMobileClient ? json({ ...data, token }, { status: 201 }) : json(data, { status: 201, headers: { "Set-Cookie": sessionCookie(token) } });
});
