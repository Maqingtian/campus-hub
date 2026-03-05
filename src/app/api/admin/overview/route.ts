import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireAdmin, requireSessionUser } from "@/lib/rbac";
import { getAdminOverview } from "@/lib/services/admin";

// 获取管理台总览数据。
export async function GET() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    requireAdmin(user.role);

    const data = await getAdminOverview();
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
