import { auth } from "@/lib/auth";
import { getQuestionDetail, updateQuestion } from "@/lib/services/questions";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { updateQuestionSchema } from "@/lib/validators/questions";

// 获取问题详情。
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await getQuestionDetail(id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 更新问题。
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = updateQuestionSchema.parse(await request.json());
    const { id } = await context.params;

    const data = await updateQuestion(id, user.id, user.role, body);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
