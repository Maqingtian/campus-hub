import { ok, fromError } from "@/lib/response";
import { generateAnswerDraft } from "@/lib/services/ai";
import { aiAnswerDraftSchema } from "@/lib/validators/ai";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const payload = aiAnswerDraftSchema.parse(await request.json());
    const { id } = await context.params;
    const data = await generateAnswerDraft(id, payload.prompt, payload.current);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
