import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { getPartnerPostDetail, updatePartnerPost } from "@/lib/services/partners";
import { updatePartnerPostSchema } from "@/lib/validators/partners";

// 获取搭子需求详情。
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = session?.user;
    const { id } = await context.params;

    const data = await getPartnerPostDetail(id, user?.id, user?.role);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 更新搭子需求。
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = updatePartnerPostSchema.parse(await request.json());
    const { id } = await context.params;

    const data = await updatePartnerPost(id, user.id, user.role, body);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
