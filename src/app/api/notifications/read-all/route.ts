import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { markAllNotificationsRead } from "@/lib/services/notifications";

// 将当前用户全部通知标记为已读。
export async function POST() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);

    const data = await markAllNotificationsRead(user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
