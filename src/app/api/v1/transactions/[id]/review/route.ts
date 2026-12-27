import { userApi } from "@/server/api";
import { reviewSchema } from "@/lib/validation";
import { reviewSeller } from "@/server/services/transactions";

export const POST = userApi({ body: reviewSchema }, ({ user, params, body }) => reviewSeller(user, params.id, body.rating, body.comment));
