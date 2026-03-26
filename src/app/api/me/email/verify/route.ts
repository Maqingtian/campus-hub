import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { verifyCurrentUserEmailCode } from "@/lib/services/users";
import { verifyEmailCodeSchema } from "@/lib/validators/auth";

// 校验当前登录用户收到的邮箱验证码。
export async function POST(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const payload = verifyEmailCodeSchema.parse(await request.json());
    const data = await verifyCurrentUserEmailCode(user.id, payload.code);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
