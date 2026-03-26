import { auth } from "@/lib/auth";
import { ok, fromError } from "@/lib/response";
import { chatWithCommunityAssistant } from "@/lib/services/ai";
import { aiChatSchema } from "@/lib/validators/ai";

export async function POST(request: Request) {
  try {
    const session = await auth();
    const payload = aiChatSchema.parse(await request.json());
    const data = await chatWithCommunityAssistant(payload.message, payload.history, session?.user?.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
