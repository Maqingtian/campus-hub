import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { reviewPartnerApplication } from "@/lib/services/partners";
import { reviewPartnerApplicationSchema } from "@/lib/validators/partners";

// 处理搭子申请状态。
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; applicationId: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = reviewPartnerApplicationSchema.parse(await request.json());
    const { id, applicationId } = await context.params;

    const data = await reviewPartnerApplication(
      id,
      applicationId,
      user.id,
      user.role,
      body.status,
    );

    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
