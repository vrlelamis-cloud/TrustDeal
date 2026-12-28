import { userApi } from "@/server/api";
import { declarePaymentSchema } from "@/lib/validation";
import { declarePayment } from "@/server/services/transactions";

export const POST = userApi({ body: declarePaymentSchema }, ({ user, params, body }) => declarePayment(user, params.id, body));
