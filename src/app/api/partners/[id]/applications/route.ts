import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import {
  createPartnerApplication,
  listReceivedApplications,
} from "@/lib/services/partners";
import { createPartnerApplicationSchema } from "@/lib/validators/partners";

// 申请加入搭子需求。
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = createPartnerApplicationSchema.parse(await request.json());
    const { id } = await context.params;

    const data = await createPartnerApplication(id, user.id, body.message);
    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}

// 查看指定搭子需求收到的申请。
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const { id } = await context.params;

    const data = await listReceivedApplications(id, user.id, user.role);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
