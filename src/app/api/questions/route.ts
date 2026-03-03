import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { createQuestionSchema, questionListQuerySchema } from "@/lib/validators/questions";
import { createQuestion, listQuestions } from "@/lib/services/questions";

// 获取问题分页列表。
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = questionListQuerySchema.parse(Object.fromEntries(searchParams.entries()));
    const data = await listQuestions(query);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 创建问题。
export async function POST(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = createQuestionSchema.parse(await request.json());

    const data = await createQuestion(user.id, body.title, body.content);
    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
