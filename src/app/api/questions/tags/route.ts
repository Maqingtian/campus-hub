import { listQuestionTags } from "@/lib/services/questions";
import { fromError, ok } from "@/lib/response";

// 获取问题标签目录，供发帖推荐与列表筛选复用。
export async function GET() {
  try {
    const data = await listQuestionTags();
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
