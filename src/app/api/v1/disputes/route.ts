import { userApi } from "@/server/api";
import { listDisputes } from "@/server/services/disputes";

export const GET = userApi({}, async ({ user }) => ({ items: await listDisputes(user) }));
