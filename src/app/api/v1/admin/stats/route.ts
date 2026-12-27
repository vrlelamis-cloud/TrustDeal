import { userApi } from "@/server/api";
import { stats } from "@/server/services/admin";

export const GET = userApi({ permission: "TRANSACTIONS_READ" }, () => stats());
