import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireAdmin, requireSessionUser } from "@/lib/rbac";
import { softDeleteQuestion } from "@/lib/services/questions";

// 管理员软删除问题。
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    requireAdmin(user.role);
    const { id } = await context.params;

    const data = await softDeleteQuestion(id, user.id, user.role);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
