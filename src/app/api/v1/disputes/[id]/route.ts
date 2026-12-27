import { userApi } from "@/server/api";
import { getDispute } from "@/server/services/disputes";

export const GET = userApi({}, ({ user, params }) => getDispute(user, params.id));
