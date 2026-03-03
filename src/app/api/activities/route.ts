import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { isAdmin, requireSessionUser } from "@/lib/rbac";
import { createActivity, listActivities } from "@/lib/services/activities";
import { activityListQuerySchema, createActivitySchema } from "@/lib/validators/activities";

// 获取活动列表。
export async function GET(request: Request) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    const { searchParams } = new URL(request.url);
    const query = activityListQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const includeHidden = isAdmin(currentUser?.role) ? query.includeHidden : false;
    const data = await listActivities({
      page: query.page,
      pageSize: query.pageSize,
      includeHidden,
      userId: currentUser?.id,
    });

    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 创建活动。
export async function POST(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = createActivitySchema.parse(await request.json());

    const data = await createActivity(user.id, {
      title: body.title,
      content: body.content,
      location: body.location,
      startAt: new Date(body.startAt),
      endAt: new Date(body.endAt),
      capacity: body.capacity,
    });

    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
