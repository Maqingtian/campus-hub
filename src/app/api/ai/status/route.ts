import { ok, fromError } from "@/lib/response";
import { getAiStatus } from "@/lib/services/ai";

export async function GET() {
  try {
    return ok(getAiStatus());
  } catch (error) {
    return fromError(error);
  }
}
