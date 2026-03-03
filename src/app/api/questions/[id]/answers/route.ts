import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { createAnswer } from "@/lib/services/answers";
import { createAnswerSchema } from "@/lib/validators/answers";

// 在指定问题下创建回答。
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = createAnswerSchema.parse(await request.json());
    const { id } = await context.params;

    const data = await createAnswer(id, user.id, body.content);
    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
