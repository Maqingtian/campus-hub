import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireAdmin, requireSessionUser } from "@/lib/rbac";
import { setActivityVisibility } from "@/lib/services/activities";
import { createAdminAuditLog } from "@/lib/services/admin";
import { activityVisibilitySchema } from "@/lib/validators/activities";

// 管理员设置活动隐藏状态。
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    requireAdmin(user.role);
    const body = activityVisibilitySchema.parse(await request.json());
    const { id } = await context.params;

    const data = await setActivityVisibility(id, user.id, body.isHidden);
    await createAdminAuditLog(user.id, {
      action: "SET_ACTIVITY_VISIBILITY",
      targetType: "ACTIVITY",
      targetId: id,
      detail: {
        isHidden: body.isHidden,
        route: "/api/admin/activities/[id]/visibility",
      },
    });
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
