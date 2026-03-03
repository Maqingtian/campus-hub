import type { Role } from "@prisma/client";
import type { Session } from "next-auth";
import { AppError } from "@/lib/errors";

export function isAdmin(role: Role | undefined) {
  return role === "ADMIN";
}

// 提取并校验登录用户信息。
export function requireSessionUser(session: Session | null) {
  const user = session?.user;

  if (!user?.id) {
    throw new AppError("未登录", "UNAUTHORIZED", 401);
  }

  if (!user.role) {
    throw new AppError("用户角色缺失", "FORBIDDEN", 403);
  }

  return {
    id: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    image: user.image,
  };
}

export function requireAdmin(role: Role | undefined) {
  if (!isAdmin(role)) {
    throw new AppError("无管理员权限", "FORBIDDEN", 403);
  }
}

export function requireOwnerOrAdmin(ownerId: string, userId: string, role: Role | undefined) {
  if (ownerId !== userId && !isAdmin(role)) {
    throw new AppError("无权限执行该操作", "FORBIDDEN", 403);
  }
}
