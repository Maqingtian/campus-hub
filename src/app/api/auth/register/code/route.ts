import { fromError, ok } from "@/lib/response";
import { sendRegistrationEmailCode } from "@/lib/services/users";
import { requestRegisterEmailCodeSchema } from "@/lib/validators/auth";

// 发送注册验证码。
export async function POST(request: Request) {
  try {
    const payload = requestRegisterEmailCodeSchema.parse(await request.json());
    const data = await sendRegistrationEmailCode(payload.email);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
