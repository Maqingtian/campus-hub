import type { EmailVerificationPurpose, Role } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/services/emails";
import { generatePlainToken, generateVerificationCode, hashToken } from "@/lib/token";

type RegisterEmailUserInput = {
  name: string;
  email: string;
  password: string;
  code: string;
};

type UpsertLocalTestUserInput = {
  name: string;
  email: string;
};

type UpdateUserSettingsInput = {
  userId: string;
  emailNotificationsEnabled: boolean;
  questionEmailNotificationsEnabled: boolean;
  activityEmailNotificationsEnabled: boolean;
  partnerEmailNotificationsEnabled: boolean;
  mapEmailNotificationsEnabled: boolean;
  systemEmailNotificationsEnabled: boolean;
};

type ChangeUserPasswordInput = {
  userId: string;
  currentPassword?: string;
  newPassword: string;
};

type ListUserSecuritySummariesInput = {
  emails: string[];
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function getAdminEmailSet() {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const values = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);

  return new Set(values);
}

function getAppBaseUrl() {
  return (process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000").trim();
}

function getPasswordResetExpiryMinutes() {
  const parsed = Number(process.env.PASSWORD_RESET_EXPIRES_MINUTES ?? "30");
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 30;
  }

  return parsed;
}

function getEmailVerificationExpiryMinutes() {
  const parsed = Number(process.env.EMAIL_VERIFICATION_EXPIRES_MINUTES ?? "10");
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 10;
  }

  return parsed;
}

function formatUserSettings(user: {
  id: string;
  name: string | null;
  email: string | null;
  emailVerifiedAt: Date | null;
  role: Role;
  emailNotificationsEnabled: boolean;
  questionEmailNotificationsEnabled: boolean;
  activityEmailNotificationsEnabled: boolean;
  partnerEmailNotificationsEnabled: boolean;
  mapEmailNotificationsEnabled: boolean;
  systemEmailNotificationsEnabled: boolean;
  createdAt: Date;
  localCredential: {
    passwordUpdatedAt: Date;
  } | null;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerifiedAt: user.emailVerifiedAt,
    role: user.role,
    emailNotificationsEnabled: user.emailNotificationsEnabled,
    emailNotificationPreferences: {
      question: user.questionEmailNotificationsEnabled,
      activity: user.activityEmailNotificationsEnabled,
      partner: user.partnerEmailNotificationsEnabled,
      map: user.mapEmailNotificationsEnabled,
      system: user.systemEmailNotificationsEnabled,
    },
    hasPasswordLogin: Boolean(user.localCredential),
    passwordUpdatedAt: user.localCredential?.passwordUpdatedAt ?? null,
    createdAt: user.createdAt,
  };
}

function getEmailVerificationPurposeLabel(purpose: EmailVerificationPurpose) {
  return purpose === "REGISTER" ? "注册" : "邮箱验证";
}

async function issueEmailVerificationCode(input: {
  email: string;
  purpose: EmailVerificationPurpose;
  userId?: string;
}) {
  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + getEmailVerificationExpiryMinutes() * 60 * 1000);

  await prisma.$transaction([
    prisma.emailVerificationCode.deleteMany({
      where: {
        email: input.email,
        purpose: input.purpose,
      },
    }),
    prisma.emailVerificationCode.create({
      data: {
        userId: input.userId,
        email: input.email,
        purpose: input.purpose,
        codeHash: hashToken(code),
        expiresAt,
      },
    }),
  ]);

  return {
    code,
    expiresAt,
    expiresInMinutes: getEmailVerificationExpiryMinutes(),
  };
}

async function consumeEmailVerificationCode(input: {
  email: string;
  purpose: EmailVerificationPurpose;
  code: string;
  userId?: string;
}) {
  const normalizedCode = input.code.trim();

  if (normalizedCode.length === 0) {
    throw new AppError("验证码不能为空", "VALIDATION_ERROR", 400);
  }

  const now = new Date();
  const record = await prisma.emailVerificationCode.findFirst({
    where: {
      email: input.email,
      purpose: input.purpose,
      codeHash: hashToken(normalizedCode),
      consumedAt: null,
      expiresAt: {
        gt: now,
      },
      ...(input.userId ? { userId: input.userId } : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
    },
  });

  if (!record) {
    throw new AppError("验证码错误或已过期", "INVALID_EMAIL_CODE", 400);
  }

  await prisma.emailVerificationCode.update({
    where: {
      id: record.id,
    },
    data: {
      consumedAt: now,
    },
  });
}

async function sendEmailVerificationCodeMessage(input: {
  to: string;
  name?: string | null;
  code: string;
  purpose: EmailVerificationPurpose;
  expiresInMinutes: number;
}) {
  const purposeLabel = getEmailVerificationPurposeLabel(input.purpose);

  return sendEmail({
    to: input.to,
    subject: `[Campus Hub] ${purposeLabel}验证码`,
    text: [
      `你好，${input.name ?? "同学"}：`,
      "",
      `你的 Campus Hub ${purposeLabel}验证码为：${input.code}`,
      `验证码 ${input.expiresInMinutes} 分钟内有效。`,
      "如果这不是你的操作，请忽略本邮件。",
    ].join("\n"),
    html: `
      <div style="font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #16324f; line-height: 1.75;">
        <p>你好，${input.name ?? "同学"}：</p>
        <p>你的 Campus Hub <strong>${purposeLabel}验证码</strong>为：</p>
        <p style="font-size: 28px; letter-spacing: 8px; font-weight: 700; color: #0f766e;">${input.code}</p>
        <p>验证码 <strong>${input.expiresInMinutes}</strong> 分钟内有效。</p>
        <p style="color: #64748b;">如果这不是你的操作，请忽略本邮件。</p>
      </div>
    `,
  });
}

// 根据邮箱判断应使用的角色。
export function resolveRoleByEmail(email: string | null | undefined): Role {
  if (!email) {
    return "USER";
  }

  const adminEmails = getAdminEmailSet();
  return adminEmails.has(email.toLowerCase()) ? "ADMIN" : "USER";
}

// 登录时同步数据库中的角色，保证 RBAC 基于持久化角色。
export async function syncUserRoleByEmail(email: string | null | undefined) {
  const role = resolveRoleByEmail(email);

  if (!email) {
    return role;
  }

  await prisma.user.updateMany({
    where: { email: email.toLowerCase() },
    data: { role },
  });

  return role;
}

// 第三方登录成功后将邮箱标记为已验证。
export async function markUserEmailVerifiedByEmail(email: string | null | undefined) {
  if (!email) {
    return false;
  }

  await prisma.user.updateMany({
    where: {
      email: email.toLowerCase(),
      emailVerifiedAt: null,
    },
    data: {
      emailVerifiedAt: new Date(),
    },
  });

  return true;
}

// 读取用户角色，用于会话回调与权限判断。
export async function getUserRoleById(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  return user?.role;
}

// 读取用户基础资料，便于页面展示当前登录信息。
export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      image: true,
      role: true,
      emailNotificationsEnabled: true,
      questionEmailNotificationsEnabled: true,
      activityEmailNotificationsEnabled: true,
      partnerEmailNotificationsEnabled: true,
      mapEmailNotificationsEnabled: true,
      systemEmailNotificationsEnabled: true,
      localCredential: {
        select: {
          id: true,
          passwordUpdatedAt: true,
        },
      },
      createdAt: true,
    },
  });
}

// 按邮箱列表读取账号安全摘要，供登录页和管理台展示邮箱验证状态。
export async function listUserSecuritySummariesByEmails(input: ListUserSecuritySummariesInput) {
  const emails = input.emails
    .map((item) => normalizeEmail(item))
    .filter((item) => item.length > 0);

  if (emails.length === 0) {
    return [];
  }

  return prisma.user.findMany({
    where: {
      email: {
        in: emails,
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      role: true,
      localCredential: {
        select: {
          id: true,
          passwordUpdatedAt: true,
        },
      },
      createdAt: true,
    },
  });
}

// 读取当前用户邮箱通知设置与账号安全摘要。
export async function getUserSettings(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      role: true,
      emailNotificationsEnabled: true,
      questionEmailNotificationsEnabled: true,
      activityEmailNotificationsEnabled: true,
      partnerEmailNotificationsEnabled: true,
      mapEmailNotificationsEnabled: true,
      systemEmailNotificationsEnabled: true,
      localCredential: {
        select: {
          id: true,
          passwordUpdatedAt: true,
        },
      },
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError("用户不存在", "NOT_FOUND", 404);
  }

  return formatUserSettings(user);
}

// 更新当前用户的邮件通知开关与分项订阅设置。
export async function updateUserSettings(input: UpdateUserSettingsInput) {
  const user = await prisma.user.update({
    where: { id: input.userId },
    data: {
      emailNotificationsEnabled: input.emailNotificationsEnabled,
      questionEmailNotificationsEnabled: input.questionEmailNotificationsEnabled,
      activityEmailNotificationsEnabled: input.activityEmailNotificationsEnabled,
      partnerEmailNotificationsEnabled: input.partnerEmailNotificationsEnabled,
      mapEmailNotificationsEnabled: input.mapEmailNotificationsEnabled,
      systemEmailNotificationsEnabled: input.systemEmailNotificationsEnabled,
    },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      role: true,
      emailNotificationsEnabled: true,
      questionEmailNotificationsEnabled: true,
      activityEmailNotificationsEnabled: true,
      partnerEmailNotificationsEnabled: true,
      mapEmailNotificationsEnabled: true,
      systemEmailNotificationsEnabled: true,
      localCredential: {
        select: {
          passwordUpdatedAt: true,
        },
      },
      createdAt: true,
    },
  });

  return formatUserSettings(user);
}

// 为当前登录用户设置或修改邮箱密码。已启用密码登录时需校验旧密码。
export async function changeUserPassword(input: ChangeUserPasswordInput) {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: {
      id: true,
      name: true,
      email: true,
      localCredential: {
        select: {
          passwordHash: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError("用户不存在", "NOT_FOUND", 404);
  }

  if (!user.email) {
    throw new AppError("当前账号未绑定邮箱，无法启用邮箱密码登录", "EMAIL_REQUIRED", 400);
  }

  if (user.localCredential) {
    if (!input.currentPassword) {
      throw new AppError("请输入当前密码", "VALIDATION_ERROR", 400);
    }

    const isMatched = await verifyPassword(input.currentPassword, user.localCredential.passwordHash);
    if (!isMatched) {
      throw new AppError("当前密码错误", "INVALID_CURRENT_PASSWORD", 400);
    }
  }

  const now = new Date();
  const passwordHash = await hashPassword(input.newPassword);

  if (user.localCredential) {
    await prisma.localCredential.update({
      where: { userId: user.id },
      data: {
        passwordHash,
        passwordUpdatedAt: now,
      },
    });
  } else {
    await prisma.localCredential.create({
      data: {
        userId: user.id,
        passwordHash,
        passwordUpdatedAt: now,
      },
    });
  }

  await sendEmail({
    to: user.email,
    subject: "[Campus Hub] 账号密码已更新",
    text: [
      `你好，${user.name ?? "同学"}：`,
      "",
      "你的 Campus Hub 账号密码已更新。",
      `更新时间：${now.toLocaleString("zh-CN", { hour12: false })}`,
      "如果这不是你的操作，请立即重新重置密码。",
    ].join("\n"),
    html: `
      <div style="font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #16324f; line-height: 1.75;">
        <p>你好，${user.name ?? "同学"}：</p>
        <p>你的 Campus Hub 账号密码已更新。</p>
        <p>更新时间：${now.toLocaleString("zh-CN", { hour12: false })}</p>
        <p style="color: #64748b;">如果这不是你的操作，请立即重新重置密码。</p>
      </div>
    `,
  });

  return {
    updatedAt: now,
    hasPasswordLogin: true,
  };
}

// 发送注册验证码，注册前先完成邮箱归属校验。
export async function sendRegistrationEmailCode(emailInput: string) {
  const email = normalizeEmail(emailInput);

  if (!email) {
    throw new AppError("邮箱不能为空", "VALIDATION_ERROR", 400);
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      localCredential: {
        select: {
          id: true,
        },
      },
    },
  });

  if (existingUser?.localCredential) {
    throw new AppError("该邮箱已注册，请直接登录", "EMAIL_ALREADY_REGISTERED", 409);
  }

  if (existingUser) {
    throw new AppError("该邮箱已被其他登录方式占用，请更换邮箱", "EMAIL_ALREADY_USED", 409);
  }

  const issued = await issueEmailVerificationCode({
    email,
    purpose: "REGISTER",
  });

  const result = await sendEmailVerificationCodeMessage({
    to: email,
    code: issued.code,
    purpose: "REGISTER",
    expiresInMinutes: issued.expiresInMinutes,
  });

  return {
    accepted: true,
    expiresInMinutes: issued.expiresInMinutes,
    deliveryMode: result.mode,
    logPath: result.targetPath,
  };
}

// 使用邮箱验证码注册本地账号，供站内凭证登录使用。
export async function registerEmailUser(input: RegisterEmailUserInput) {
  const email = normalizeEmail(input.email);

  if (!email) {
    throw new AppError("邮箱不能为空", "VALIDATION_ERROR", 400);
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      localCredential: {
        select: {
          id: true,
        },
      },
    },
  });

  if (existingUser?.localCredential) {
    throw new AppError("该邮箱已注册，请直接登录", "EMAIL_ALREADY_REGISTERED", 409);
  }

  if (existingUser) {
    throw new AppError("该邮箱已被其他登录方式占用，请更换邮箱", "EMAIL_ALREADY_USED", 409);
  }

  await consumeEmailVerificationCode({
    email,
    purpose: "REGISTER",
    code: input.code,
  });

  const role = resolveRoleByEmail(email);
  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  return prisma.user.create({
    data: {
      email,
      name: input.name.trim(),
      role,
      emailVerifiedAt: now,
      localCredential: {
        create: {
          passwordHash,
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
      role: true,
      createdAt: true,
    },
  });
}

// 发送当前用户邮箱验证验证码，便于将第三方账号补齐为可发信状态。
export async function sendCurrentUserEmailVerificationCode(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerifiedAt: true,
    },
  });

  if (!user) {
    throw new AppError("用户不存在", "NOT_FOUND", 404);
  }

  if (!user.email) {
    throw new AppError("当前账号未绑定邮箱", "EMAIL_REQUIRED", 400);
  }

  if (user.emailVerifiedAt) {
    return {
      accepted: true,
      alreadyVerified: true,
      expiresInMinutes: 0,
      deliveryMode: null,
      logPath: null,
    };
  }

  const issued = await issueEmailVerificationCode({
    userId: user.id,
    email: user.email,
    purpose: "VERIFY_EMAIL",
  });

  const result = await sendEmailVerificationCodeMessage({
    to: user.email,
    name: user.name,
    code: issued.code,
    purpose: "VERIFY_EMAIL",
    expiresInMinutes: issued.expiresInMinutes,
  });

  return {
    accepted: true,
    alreadyVerified: false,
    expiresInMinutes: issued.expiresInMinutes,
    deliveryMode: result.mode,
    logPath: result.targetPath,
  };
}

// 使用当前邮箱的验证码完成邮箱验证。
export async function verifyCurrentUserEmailCode(userId: string, code: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailVerifiedAt: true,
    },
  });

  if (!user) {
    throw new AppError("用户不存在", "NOT_FOUND", 404);
  }

  if (!user.email) {
    throw new AppError("当前账号未绑定邮箱", "EMAIL_REQUIRED", 400);
  }

  if (user.emailVerifiedAt) {
    return {
      verified: true,
      emailVerifiedAt: user.emailVerifiedAt,
    };
  }

  await consumeEmailVerificationCode({
    userId: user.id,
    email: user.email,
    purpose: "VERIFY_EMAIL",
    code,
  });

  const now = new Date();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: now,
    },
  });

  return {
    verified: true,
    emailVerifiedAt: now,
  };
}

// 给当前用户邮箱发送测试邮件，用于验收 SMTP 配置是否可用。
export async function sendCurrentUserTestEmail(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  if (!user) {
    throw new AppError("用户不存在", "NOT_FOUND", 404);
  }

  if (!user.email) {
    throw new AppError("当前账号未绑定邮箱", "EMAIL_REQUIRED", 400);
  }

  const result = await sendEmail({
    to: user.email,
    subject: "[Campus Hub] 邮件通道测试",
    text: [
      `你好，${user.name ?? "同学"}：`,
      "",
      "这是一封来自 Campus Hub 的测试邮件。",
      "如果你看到这封邮件，说明站内 SMTP 配置已生效，后续通知、验证码和重置密码邮件都可以正常发送。",
      `发送时间：${new Date().toLocaleString("zh-CN", { hour12: false })}`,
    ].join("\n"),
    html: `
      <div style="font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #16324f; line-height: 1.75;">
        <p>你好，${user.name ?? "同学"}：</p>
        <p>这是一封来自 <strong>Campus Hub</strong> 的测试邮件。</p>
        <p>如果你看到这封邮件，说明站内 SMTP 配置已生效，后续通知、验证码和重置密码邮件都可以正常发送。</p>
      </div>
    `,
  });

  return {
    sent: true,
    deliveryMode: result.mode,
    logPath: result.targetPath,
  };
}

// 校验邮箱密码登录，并返回登录会话所需的用户信息。
export async function verifyEmailPasswordUser(emailInput: string, password: string) {
  const email = normalizeEmail(emailInput);

  if (!email || !password) {
    throw new AppError("请输入邮箱和密码", "VALIDATION_ERROR", 400);
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      localCredential: {
        select: {
          passwordHash: true,
        },
      },
    },
  });

  if (!user?.localCredential) {
    return null;
  }

  const isMatched = await verifyPassword(password, user.localCredential.passwordHash);
  if (!isMatched) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

// 发起忘记密码流程。为避免枚举邮箱，返回结果始终保持一致。
export async function requestPasswordReset(emailInput: string) {
  const email = normalizeEmail(emailInput);

  if (!email) {
    throw new AppError("邮箱不能为空", "VALIDATION_ERROR", 400);
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      localCredential: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!user?.email || !user.localCredential) {
    return { accepted: true };
  }

  const plainToken = generatePlainToken();
  const tokenHash = hashToken(plainToken);
  const expiresAt = new Date(Date.now() + getPasswordResetExpiryMinutes() * 60 * 1000);
  const resetLink = `${getAppBaseUrl()}/reset-password?token=${plainToken}`;

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    }),
  ]);

  await sendEmail({
    to: user.email,
    subject: "[Campus Hub] 重置密码",
    text: [
      `你好，${user.name ?? "同学"}：`,
      "",
      "我们收到了你的密码重置请求。",
      `请在 ${getPasswordResetExpiryMinutes()} 分钟内打开以下链接重置密码：`,
      resetLink,
      "",
      "如果这不是你的操作，可以忽略这封邮件。",
    ].join("\n"),
    html: `
      <div style="font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #16324f; line-height: 1.75;">
        <p>你好，${user.name ?? "同学"}：</p>
        <p>我们收到了你的密码重置请求。</p>
        <p>请在 ${getPasswordResetExpiryMinutes()} 分钟内点击以下链接重置密码：</p>
        <p><a href="${resetLink}">重置密码</a></p>
        <p style="color: #64748b;">如果这不是你的操作，可以忽略这封邮件。</p>
      </div>
    `,
  });

  return { accepted: true };
}

// 使用有效令牌重置密码，并使令牌立即失效。
export async function resetPasswordByToken(token: string, password: string) {
  const normalizedToken = token.trim();

  if (!normalizedToken) {
    throw new AppError("重置令牌不能为空", "VALIDATION_ERROR", 400);
  }

  const now = new Date();
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: {
      tokenHash: hashToken(normalizedToken),
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true,
      user: {
        select: {
          localCredential: {
            select: {
              id: true,
            },
          },
        },
      },
    },
  });

  if (!resetToken || resetToken.usedAt || resetToken.expiresAt < now) {
    throw new AppError("重置链接无效或已过期", "INVALID_RESET_TOKEN", 400);
  }

  if (!resetToken.user.localCredential) {
    throw new AppError("该账号未启用邮箱密码登录", "PASSWORD_LOGIN_NOT_ENABLED", 400);
  }

  const passwordHash = await hashPassword(password);

  await prisma.$transaction([
    prisma.localCredential.update({
      where: { userId: resetToken.userId },
      data: {
        passwordHash,
        passwordUpdatedAt: now,
      },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: {
        usedAt: now,
      },
    }),
    prisma.passwordResetToken.deleteMany({
      where: {
        userId: resetToken.userId,
        id: {
          not: resetToken.id,
        },
      },
    }),
  ]);

  return {
    updatedAt: now,
  };
}

// 登录测试账号时自动补齐用户记录，避免每次联调都手动建号。
export async function upsertLocalTestUser(input: UpsertLocalTestUserInput) {
  const email = normalizeEmail(input.email);
  const role = resolveRoleByEmail(email);
  const now = new Date();

  return prisma.user.upsert({
    where: { email },
    update: {
      name: input.name.trim(),
      role,
      emailVerifiedAt: now,
    },
    create: {
      email,
      name: input.name.trim(),
      role,
      emailVerifiedAt: now,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });
}
