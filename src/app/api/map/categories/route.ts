import { fromError, ok } from "@/lib/response";
import { listMapCategories } from "@/lib/services/map";

// 获取地图分类字典。
export async function GET() {
  try {
    const data = await listMapCategories();
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
