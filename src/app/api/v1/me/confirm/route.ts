import { deleteAccountSchema } from "@/lib/validation";
import { userApi } from "@/server/api";
import { confirmPassword } from "@/server/services/auth";

export const POST = userApi({ body: deleteAccountSchema }, ({ user, body, ipHash }) => confirmPassword(user, body.password, ipHash));
