import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .email("请输入合法邮箱");

const passwordSchema = z
  .string()
  .min(8, "密码至少需要 8 位")
  .max(64, "密码不能超过 64 位")
  .regex(/[A-Za-z]/, "密码至少包含一个英文字母")
  .regex(/\d/, "密码至少包含一个数字");

const emailCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "请输入 6 位数字验证码");

export const requestRegisterEmailCodeSchema = z.object({
  email: emailSchema,
});

export const registerEmailUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "昵称至少需要 2 个字符")
    .max(30, "昵称不能超过 30 个字符"),
  email: emailSchema,
  password: passwordSchema,
  code: emailCodeSchema,
});

export const requestPasswordResetSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z
    .string()
    .trim()
    .min(1, "重置令牌不能为空"),
  password: passwordSchema,
});

export const verifyEmailCodeSchema = z.object({
  code: emailCodeSchema,
});

export const updateUserSettingsSchema = z.object({
  emailNotificationsEnabled: z.boolean(),
  questionEmailNotificationsEnabled: z.boolean(),
  activityEmailNotificationsEnabled: z.boolean(),
  partnerEmailNotificationsEnabled: z.boolean(),
  mapEmailNotificationsEnabled: z.boolean(),
  systemEmailNotificationsEnabled: z.boolean(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: passwordSchema,
});
