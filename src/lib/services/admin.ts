import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type AdminAuditLogInput = {
  action: string;
  targetType: string;
  targetId: string;
  detail?: Prisma.InputJsonValue;
};

// 写入管理员操作审计日志，便于管理台追踪关键操作。
export async function createAdminAuditLog(actorId: string, input: AdminAuditLogInput) {
  return prisma.adminAuditLog.create({
    data: {
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      detail: input.detail,
      actorId,
    },
    select: {
      id: true,
      action: true,
      targetType: true,
      targetId: true,
      createdAt: true,
    },
  });
}

// 获取管理台总览数据，包含问题、回答、活动、用户账号状态和最近操作日志。
export async function getAdminOverview() {
  const [questions, answers, activities, users, logs] = await prisma.$transaction([
    prisma.question.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        title: true,
        createdAt: true,
        deletedAt: true,
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        deletedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.answer.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        content: true,
        createdAt: true,
        deletedAt: true,
        question: {
          select: {
            id: true,
            title: true,
          },
        },
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        deletedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        title: true,
        startAt: true,
        endAt: true,
        isHidden: true,
        hiddenAt: true,
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        hiddenBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerifiedAt: true,
        emailNotificationsEnabled: true,
        createdAt: true,
        localCredential: {
          select: {
            passwordUpdatedAt: true,
          },
        },
      },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        detail: true,
        createdAt: true,
        actor: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    questions,
    answers,
    activities,
    users,
    logs,
  };
}
