import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { sendCurrentUserTestEmail } from "@/lib/services/users";

// 给当前用户发送一封测试邮件，用于验证 SMTP 配置。
export async function POST() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const data = await sendCurrentUserTestEmail(user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
