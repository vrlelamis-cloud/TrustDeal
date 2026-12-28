import { userApi } from "@/server/api";
import { meet } from "@/server/services/meet";

export const GET = userApi({ limit: { name: "meet", max: 90, windowSec: 600, by: "user" } }, ({ user, params }) => meet(user, params.id));
