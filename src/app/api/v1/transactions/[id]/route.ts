import { userApi } from "@/server/api";
import { getTransaction } from "@/server/services/transactions";

export const GET = userApi({}, ({ user, params }) => getTransaction(user, params.id));
