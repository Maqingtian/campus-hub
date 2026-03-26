import { ok, fromError } from "@/lib/response";
import { generateMapPlaceSummary } from "@/lib/services/ai";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const data = await generateMapPlaceSummary(id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
