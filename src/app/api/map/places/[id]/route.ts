import { fromError, ok } from "@/lib/response";
import { getMapPlaceDetail } from "@/lib/services/map";

// 获取地点详情。
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await getMapPlaceDetail(id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
