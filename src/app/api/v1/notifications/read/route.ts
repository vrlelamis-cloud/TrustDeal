import { userApi } from "@/server/api";
import { z } from "zod";
import { markRead } from "@/server/services/misc";

/** Sans id : tout marquer comme lu. */
export const POST = userApi({ body: z.object({ id: z.uuid().optional() }) }, async ({ user, body }) => ({ updated: (await markRead(user, body.id)).count }));
