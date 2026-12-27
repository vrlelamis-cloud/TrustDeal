import { userApi } from "@/server/api";
import { revenues } from "@/server/services/transactions";

export const GET = userApi({}, ({ user }) => revenues(user));
