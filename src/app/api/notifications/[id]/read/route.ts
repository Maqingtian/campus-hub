import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { markNotificationRead } from "@/lib/services/notifications";

// 将指定通知标记为已读。
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const { id } = await context.params;

    const data = await markNotificationRead(user.id, id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
