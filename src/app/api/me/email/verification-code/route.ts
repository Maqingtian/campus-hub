import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { sendCurrentUserEmailVerificationCode } from "@/lib/services/users";

// 为当前登录用户发送邮箱验证码。
export async function POST() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const data = await sendCurrentUserEmailVerificationCode(user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
