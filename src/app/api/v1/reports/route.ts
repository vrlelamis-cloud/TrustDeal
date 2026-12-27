import { json, userApi } from "@/server/api";
import { reportSchema } from "@/lib/validation";
import { createReport } from "@/server/services/misc";

export const POST = userApi({ body: reportSchema, limit: { name: "report", max: 10, windowSec: 3600, by: "user" } }, async ({ user, body }) => json(await createReport(user, body), { status: 201 }));
