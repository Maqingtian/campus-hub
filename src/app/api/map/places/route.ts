import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { createMapPlace, listMapPlaces } from "@/lib/services/map";
import { createMapPlaceSchema, mapPlaceListQuerySchema } from "@/lib/validators/map";

// 获取地点列表。
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = mapPlaceListQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const data = await listMapPlaces({
      page: query.page,
      pageSize: query.pageSize,
      categoryCode: query.category,
    });

    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 添加地点。
export async function POST(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const body = createMapPlaceSchema.parse(await request.json());

    const data = await createMapPlace(user.id, body);
    return ok(data, 201);
  } catch (error) {
    return fromError(error);
  }
}
