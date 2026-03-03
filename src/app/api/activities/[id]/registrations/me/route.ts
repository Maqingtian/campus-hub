import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { cancelActivityRegistration } from "@/lib/services/activities";

// 取消当前用户在指定活动中的报名。
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const { id } = await context.params;

    const data = await cancelActivityRegistration(id, user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
