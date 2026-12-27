import { userApi } from "@/server/api";
import { renewInvitation, revokeInvitation } from "@/server/services/transactions";

export const POST = userApi({ limit: { name: "invite", max: 20, windowSec: 3600, by: "user" } }, ({ user, params }) => renewInvitation(user, params.id));
export const DELETE = userApi({}, ({ user, params }) => revokeInvitation(user, params.id));
