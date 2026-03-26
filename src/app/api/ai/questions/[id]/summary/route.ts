import { ok, fromError } from "@/lib/response";
import { generateQuestionSummary } from "@/lib/services/ai";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const data = await generateQuestionSummary(id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
