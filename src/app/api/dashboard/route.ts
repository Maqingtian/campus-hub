import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { getDashboardData } from "@/lib/services/dashboard";

// 获取首页驾驶舱聚合数据。
export async function GET() {
  try {
    const session = await auth();
    const user = session?.user;
    const data = await getDashboardData(user?.id, user?.role);

    return ok({
      viewer: {
        isLoggedIn: Boolean(user?.id),
        name: user?.name ?? null,
        role: user?.role ?? null,
      },
      ...data,
    });
  } catch (error) {
    return fromError(error);
  }
}
