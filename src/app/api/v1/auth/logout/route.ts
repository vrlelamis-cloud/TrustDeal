import { json, publicApi } from "@/server/api";
import { logout } from "@/server/services/auth";
import { clearCookie } from "@/server/session";

export const POST = publicApi({}, async ({ user }) => {
  await logout(user);
  return json({ ok: true }, { headers: { "Set-Cookie": clearCookie() } });
});
