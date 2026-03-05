import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { countUnreadNotifications } from "@/lib/services/notifications";

// 获取当前登录用户未读通知数量。
export async function GET() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);

    const unreadCount = await countUnreadNotifications(user.id);
    return ok({ unreadCount });
  } catch (error) {
    return fromError(error);
  }
}
