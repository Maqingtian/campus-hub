import { auth } from "@/lib/auth";
import { ok, fromError } from "@/lib/response";
import { generateCommunityBrief } from "@/lib/services/ai";

export async function GET() {
  try {
    const session = await auth();
    const data = await generateCommunityBrief(session?.user?.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
