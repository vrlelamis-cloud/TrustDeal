import { userApi } from "@/server/api";
import { acceptInvitationSchema } from "@/lib/validation";
import { acceptInvitation } from "@/server/services/transactions";

export const POST = userApi({ body: acceptInvitationSchema }, ({ user, params }) => acceptInvitation(user, params.token));
