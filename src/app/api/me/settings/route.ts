import { auth } from "@/lib/auth";
import { fromError, ok } from "@/lib/response";
import { requireSessionUser } from "@/lib/rbac";
import { getUserSettings, updateUserSettings } from "@/lib/services/users";
import { updateUserSettingsSchema } from "@/lib/validators/auth";

// 获取当前用户的账号设置摘要。
export async function GET() {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const data = await getUserSettings(user.id);
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}

// 更新当前用户的账号设置。
export async function PATCH(request: Request) {
  try {
    const session = await auth();
    const user = requireSessionUser(session);
    const payload = updateUserSettingsSchema.parse(await request.json());
    const data = await updateUserSettings({
      userId: user.id,
      emailNotificationsEnabled: payload.emailNotificationsEnabled,
      questionEmailNotificationsEnabled: payload.questionEmailNotificationsEnabled,
      activityEmailNotificationsEnabled: payload.activityEmailNotificationsEnabled,
      partnerEmailNotificationsEnabled: payload.partnerEmailNotificationsEnabled,
      mapEmailNotificationsEnabled: payload.mapEmailNotificationsEnabled,
      systemEmailNotificationsEnabled: payload.systemEmailNotificationsEnabled,
    });
    return ok(data);
  } catch (error) {
    return fromError(error);
  }
}
