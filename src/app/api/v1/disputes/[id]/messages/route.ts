import { userApi } from "@/server/api";
import { disputeMessageSchema } from "@/lib/validation";
import { addMessage } from "@/server/services/disputes";

export const POST = userApi({ body: disputeMessageSchema, limit: { name: "dispute-msg", max: 30, windowSec: 3600, by: "user" } }, ({ user, params, body }) => addMessage(user, params.id, body));
