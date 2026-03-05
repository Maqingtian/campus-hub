import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { listNotifications } from "@/lib/services/notifications";
import { notificationListQuerySchema } from "@/lib/validators/notifications";

// 获取当前登录用户通知列表。
export async function GET(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const { searchParams } = new URL(request.url);
    const query = notificationListQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const data = await listNotifications({
      userId: user.id,
      page: query.page,
      pageSize: query.pageSize,
      onlyUnread: query.onlyUnread,
    });

    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
