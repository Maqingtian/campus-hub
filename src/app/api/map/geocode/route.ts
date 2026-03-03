import { fromError, ok } from "@/lib/response";
import { geocodeAddress } from "@/lib/services/map";
import { geocodeQuerySchema } from "@/lib/validators/map";

// 地址转坐标接口，支持 nominatim 与 mock 两种模式。
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = geocodeQuerySchema.parse(Object.fromEntries(searchParams.entries()));

    const data = await geocodeAddress(query.address, query.provider);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
