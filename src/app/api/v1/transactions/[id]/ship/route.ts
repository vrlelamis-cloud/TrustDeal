import { userApi } from "@/server/api";
import { shipSchema } from "@/lib/validation";
import { declareShipment } from "@/server/services/transactions";

export const POST = userApi({ body: shipSchema }, ({ user, params, body }) => declareShipment(user, params.id, body));
