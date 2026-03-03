import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { updateAnswer } from "@/lib/services/answers";
import { updateAnswerSchema } from "@/lib/validators/answers";

// 更新回答。
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = updateAnswerSchema.parse(await request.json());
    const { id } = await context.params;

    const data = await updateAnswer(id, user.id, user.role, body.content);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
