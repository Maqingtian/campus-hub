import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { withdrawPartnerApplication } from "@/lib/services/partners";

// 撤回当前登录用户对该搭子需求的申请。
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const { id } = await context.params;

    const data = await withdrawPartnerApplication(id, user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
