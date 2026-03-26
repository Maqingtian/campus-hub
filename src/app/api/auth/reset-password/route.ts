import { fromError, ok } from "@/lib/response";
import { resetPasswordByToken } from "@/lib/services/users";
import { resetPasswordSchema } from "@/lib/validators/auth";

// 使用邮件中的重置令牌更新密码。
export async function POST(request: Request) {
  try {
    const payload = resetPasswordSchema.parse(await request.json());
    const data = await resetPasswordByToken(payload.token, payload.password);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
