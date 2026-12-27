import { userApi } from "@/server/api";
import { sandboxSchema } from "@/lib/validation";
import { simulate } from "@/server/services/payments";

/** MODE DÉMO UNIQUEMENT : renvoie 404 dès qu'un vrai prestataire est configuré. */
export const POST = userApi({ body: sandboxSchema }, ({ user, params, body }) => simulate(user, params.id, body.outcome));
