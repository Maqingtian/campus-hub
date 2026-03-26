import { ok, fromError } from "@/lib/response";
import { generatePartnerApplicationDraft } from "@/lib/services/ai";
import { aiPartnerApplicationDraftSchema } from "@/lib/validators/ai";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const payload = aiPartnerApplicationDraftSchema.parse(await request.json());
    const { id } = await context.params;
    const data = await generatePartnerApplicationDraft(id, payload.prompt, payload.current);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
