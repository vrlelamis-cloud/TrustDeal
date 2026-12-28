import { userApi } from "@/server/api";
import { receiveSchema } from "@/lib/validation";
import { confirmReceipt } from "@/server/services/transactions";

export const POST = userApi({ body: receiveSchema }, ({ user, params, body }) => confirmReceipt(user, params.id, body));
