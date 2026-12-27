import { userApi } from "@/server/api";
import { listNotifications, unreadCount } from "@/server/services/misc";

export const GET = userApi({}, async ({ user }) => ({ unread: await unreadCount(user.id), items: await listNotifications(user) }));
