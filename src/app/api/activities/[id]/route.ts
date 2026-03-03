import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { isAdmin } from "@/lib/rbac";
import { getActivityDetail } from "@/lib/services/activities";

// 获取活动详情。
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = session?.user;
    const { id } = await context.params;

    const data = await getActivityDetail(id, user?.id, isAdmin(user?.role));
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
