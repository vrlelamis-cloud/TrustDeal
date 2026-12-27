import { json, userApi } from "@/server/api";
import { openDisputeSchema } from "@/lib/validation";
import { openDispute } from "@/server/services/disputes";

export const POST = userApi({ body: openDisputeSchema }, async ({ user, params, body }) => json(await openDispute(user, params.id, body), { status: 201 }));
