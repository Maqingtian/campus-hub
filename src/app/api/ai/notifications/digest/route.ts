import { auth } from "@/lib/auth";
import { ok, fromError } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { generateNotificationDigest } from "@/lib/services/ai";

export async function GET() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const data = await generateNotificationDigest(user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
