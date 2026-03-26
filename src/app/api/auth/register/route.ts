import { fromError, ok } from "@/lib/response";
import { registerEmailUser } from "@/lib/services/users";
import { registerEmailUserSchema } from "@/lib/validators/auth";

// 注册邮箱密码账号，注册前需先完成邮箱验证码校验。
export async function POST(request: Request) {
  try {
    const payload = registerEmailUserSchema.parse(await request.json());
    const user = await registerEmailUser(payload);
    return ok(user, 201);
  } catch (error) {
    return fromError(error);
  }
}
