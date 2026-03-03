import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { registerActivity } from "@/lib/services/activities";

// 报名活动。
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const { id } = await context.params;
    const data = await registerActivity(id, user.id);
    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
