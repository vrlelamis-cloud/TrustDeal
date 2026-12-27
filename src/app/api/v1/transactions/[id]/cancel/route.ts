import { userApi } from "@/server/api";
import { cancelSchema } from "@/lib/validation";
import { cancelTransaction } from "@/server/services/transactions";

export const POST = userApi({ body: cancelSchema }, ({ user, params, body }) => cancelTransaction(user, params.id, body.reason));
