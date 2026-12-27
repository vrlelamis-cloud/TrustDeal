import { userApi } from "@/server/api";
import { json } from "@/server/api";
import { db } from "@/lib/db";
import { deleteAccountSchema, profileSchema, settingsSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { deleteAccount } from "@/server/services/auth";
import { getTrustScore } from "@/server/services/trustscore";
import { clearCookie } from "@/server/session";

export const GET = userApi({}, async ({ user }) => {
  const { sessionId: _s, confirmedAt: _c, ...me } = user;
  return { user: me, trustScore: await getTrustScore(user.id) };
});

export const PATCH = userApi({ body: profileSchema.extend(settingsSchema.shape) }, async ({ user, body }) => {
  await db.user.update({
    where: { id: user.id },
    data: { ...body, city: body.city === undefined ? undefined : body.city || null, bio: body.bio === undefined ? undefined : body.bio || null },
  });
  await audit({ action: "profile.updated", actorId: user.id, metadata: { champs: Object.keys(body) } });
});

export const DELETE = userApi({ body: deleteAccountSchema }, async ({ user, body }) => {
  await deleteAccount(user, body.password);
  return json({ ok: true }, { headers: { "Set-Cookie": clearCookie() } });
});
