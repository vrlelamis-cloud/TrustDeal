import { userApi } from "@/server/api";
import { answerPaymentSchema } from "@/lib/validation";
import { answerPayment } from "@/server/services/transactions";

export const POST = userApi({ body: answerPaymentSchema }, ({ user, params, body }) => answerPayment(user, params.id, body.received));
