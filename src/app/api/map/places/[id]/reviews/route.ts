import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { listMapReviews, upsertMapReview } from "@/lib/services/map";
import { mapReviewListQuerySchema, upsertMapReviewSchema } from "@/lib/validators/map";

// 获取某地点全部评价。
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const query = mapReviewListQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const data = await listMapReviews({
      placeId: id,
      page: query.page,
      pageSize: query.pageSize,
    });

    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 添加或更新当前用户在该地点的评价。
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = upsertMapReviewSchema.parse(await request.json());
    const { id } = await context.params;

    const data = await upsertMapReview(id, user.id, body);
    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
