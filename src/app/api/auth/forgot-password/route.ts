import { fromError, ok } from "@/lib/response";
import { requestPasswordReset } from "@/lib/services/users";
import { requestPasswordResetSchema } from "@/lib/validators/auth";

// 发起忘记密码流程。无论邮箱是否存在，都返回统一结果。
export async function POST(request: Request) {
  try {
    const payload = requestPasswordResetSchema.parse(await request.json());
    const data = await requestPasswordReset(payload.email);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
