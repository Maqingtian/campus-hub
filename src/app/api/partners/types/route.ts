import { fromError, ok } from "@/lib/response";
import { listPartnerTypes } from "@/lib/services/partners";

// 获取搭子类型列表。
export async function GET() {
  try {
    const data = await listPartnerTypes();
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
