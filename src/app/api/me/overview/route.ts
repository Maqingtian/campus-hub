import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { getMyWorkspaceData } from "@/lib/services/workspace";

// 获取当前用户工作台数据。
export async function GET() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const data = await getMyWorkspaceData(user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
