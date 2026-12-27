import { userApi } from "@/server/api";
import { getPayment } from "@/server/services/payments";

/** Le serveur redemande l'état au prestataire à chaque appel tant que le paiement est en cours. */
export const GET = userApi({ limit: { name: "pay-status", max: 200, windowSec: 600, by: "user" } }, ({ user, params }) => getPayment(user, params.id));
