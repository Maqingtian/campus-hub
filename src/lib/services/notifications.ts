import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";

export type ListNotificationsInput = {
  userId: string;
  page: number;
  pageSize: number;
  onlyUnread?: boolean;
};

export type CreateNotificationInput = {
  userId: string;
  actorId?: string | null;
  type: string;
  title: string;
  content?: string;
  link?: string;
  payload?: Prisma.InputJsonValue;
};

// 创建单条站内通知。
export async function createNotification(input: CreateNotificationInput) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      actorId: input.actorId ?? null,
      type: input.type,
      title: input.title,
      content: input.content,
      link: input.link,
      payload: input.payload,
    },
    select: {
      id: true,
      userId: true,
      type: true,
      title: true,
      createdAt: true,
    },
  });
}

// 批量创建通知（会自动过滤无效项）。
export async function createNotifications(inputs: CreateNotificationInput[]) {
  const validItems = inputs.filter(
    (item) => item.userId.length > 0 && item.title.length > 0,
  );

  if (validItems.length === 0) {
    return { count: 0 };
  }

  const created = await prisma.$transaction(
    validItems.map((item) =>
      prisma.notification.create({
        data: {
          userId: item.userId,
          actorId: item.actorId ?? null,
          type: item.type,
          title: item.title,
          content: item.content,
          link: item.link,
          payload: item.payload,
        },
        select: { id: true },
      }),
    ),
  );

  return { count: created.length };
}

// 分页读取当前用户通知。
export async function listNotifications(input: ListNotificationsInput) {
  const where = {
    userId: input.userId,
    ...(input.onlyUnread ? { isRead: false } : {}),
  };

  const skip = (input.page - 1) * input.pageSize;

  const [total, items] = await prisma.$transaction([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      skip,
      take: input.pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        title: true,
        content: true,
        link: true,
        payload: true,
        isRead: true,
        readAt: true,
        createdAt: true,
        actor: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    }),
  ]);

  return {
    total,
    page: input.page,
    pageSize: input.pageSize,
    items,
  };
}

// 统计当前用户未读通知数。
export async function countUnreadNotifications(userId: string) {
  return prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });
}

// 标记单条通知为已读。
export async function markNotificationRead(userId: string, notificationId: string) {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: {
      id: true,
      userId: true,
      isRead: true,
      readAt: true,
    },
  });

  if (!notification || notification.userId !== userId) {
    throw new AppError("通知不存在", "NOT_FOUND", 404);
  }

  if (notification.isRead) {
    return {
      id: notification.id,
      isRead: true,
      readAt: notification.readAt,
    };
  }

  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: {
      isRead: true,
      readAt: new Date(),
    },
    select: {
      id: true,
      isRead: true,
      readAt: true,
    },
  });

  return updated;
}

// 一键标记当前用户全部未读通知为已读。
export async function markAllNotificationsRead(userId: string) {
  const now = new Date();
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: now,
    },
  });

  return {
    updatedCount: result.count,
    readAt: now,
  };
}
