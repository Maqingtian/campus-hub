import { auth } from "@/lib/auth";
import { ok, fromError } from "@/lib/response";
import { requireAdmin, requireSessionUser } from "@/lib/rbac";
import { generateAdminReport } from "@/lib/services/ai";

export async function GET() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    requireAdmin(user.role);

    const data = await generateAdminReport();
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
