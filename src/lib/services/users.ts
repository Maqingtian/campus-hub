import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function getAdminEmailSet() {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const values = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);

  return new Set(values);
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
      image: true,
      role: true,
      createdAt: true,
    },
  });
}
