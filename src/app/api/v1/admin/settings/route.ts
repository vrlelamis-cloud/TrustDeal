import { userApi } from "@/server/api";
import { adminSettingsSchema } from "@/lib/validation";
import { updateSettings } from "@/server/services/admin";
import { getSettings } from "@/server/settings";

export const GET = userApi({ permission: "SETTINGS_MANAGE" }, () => getSettings());
export const PUT = userApi({ permission: "SETTINGS_MANAGE", confirm: true, body: adminSettingsSchema }, ({ user, body }) => updateSettings(user, body));
