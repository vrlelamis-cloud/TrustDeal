import { userApi } from "@/server/api";
import { changePasswordSchema } from "@/lib/validation";
import { changePassword } from "@/server/services/auth";

export const POST = userApi({ body: changePasswordSchema }, ({ user, body }) => changePassword(user, body.currentPassword, body.newPassword));
