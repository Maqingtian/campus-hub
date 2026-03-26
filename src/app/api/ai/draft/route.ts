import { ok, fromError } from "@/lib/response";
import { generateDraftWithAi } from "@/lib/services/ai";
import { aiDraftSchema } from "@/lib/validators/ai";

export async function POST(request: Request) {
  try {
    const payload = aiDraftSchema.parse(await request.json());
    const data = await generateDraftWithAi(payload);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
