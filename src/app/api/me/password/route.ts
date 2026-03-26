import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { changeUserPassword } from "@/lib/services/users";
import { changePasswordSchema } from "@/lib/validators/auth";

// 已登录用户设置或修改邮箱密码。
export async function PATCH(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const payload = changePasswordSchema.parse(await request.json());
    const data = await changeUserPassword({
      userId: user.id,
      currentPassword: payload.currentPassword,
      newPassword: payload.newPassword,
    });
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
