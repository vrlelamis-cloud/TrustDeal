import { publicApi } from "@/server/api";
import { getInvitation } from "@/server/services/transactions";

export const GET = publicApi({ limit: { name: "invite-view", max: 120, windowSec: 600 } }, ({ params, user }) => getInvitation(params.token, user));
