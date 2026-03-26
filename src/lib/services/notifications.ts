import { Prisma } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/services/emails";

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

type NotificationRecipient = {
  email: string | null;
  emailVerifiedAt: Date | null;
  name: string | null;
  emailNotificationsEnabled: boolean;
  questionEmailNotificationsEnabled: boolean;
  activityEmailNotificationsEnabled: boolean;
  partnerEmailNotificationsEnabled: boolean;
  mapEmailNotificationsEnabled: boolean;
  systemEmailNotificationsEnabled: boolean;
};

function isEmailNotificationEnabled(recipient: NotificationRecipient, type: string) {
  if (!recipient.email || !recipient.emailVerifiedAt || !recipient.emailNotificationsEnabled) {
    return false;
  }

  if (type.startsWith("QUESTION_")) {
    return recipient.questionEmailNotificationsEnabled;
  }

  if (type.startsWith("ACTIVITY_")) {
    return recipient.activityEmailNotificationsEnabled;
  }

  if (type.startsWith("PARTNER_")) {
    return recipient.partnerEmailNotificationsEnabled;
  }

  if (type.startsWith("MAP_")) {
    return recipient.mapEmailNotificationsEnabled;
  }

  return recipient.systemEmailNotificationsEnabled;
}

function getAppBaseUrl() {
  return (process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000").trim();
}

function toAbsoluteLink(link: string | null | undefined) {
  if (!link) {
    return null;
  }

  if (link.startsWith("http://") || link.startsWith("https://")) {
    return link;
  }

  return `${getAppBaseUrl()}${link.startsWith("/") ? link : `/${link}`}`;
}

async function deliverNotificationEmail(notification: {
  recipient: NotificationRecipient;
  actor: { name: string | null; email: string | null } | null;
  type: string;
  title: string;
  content: string | null;
  link: string | null;
  createdAt: Date;
}) {
  const recipientEmail = notification.recipient.email;

  if (!recipientEmail || !isEmailNotificationEnabled(notification.recipient, notification.type)) {
    return null;
  }

  const actorName = notification.actor?.name ?? notification.actor?.email ?? "系统";
  const absoluteLink = toAbsoluteLink(notification.link);
  const textParts = [
    `你好，${notification.recipient.name ?? "同学"}：`,
    "",
    `你收到了一条新的站内通知：${notification.title}`,
    `触发来源：${actorName}`,
    `通知时间：${notification.createdAt.toLocaleString("zh-CN", { hour12: false })}`,
  ];

  if (notification.content) {
    textParts.push(`通知内容：${notification.content}`);
  }

  if (absoluteLink) {
    textParts.push(`查看详情：${absoluteLink}`);
  }

  textParts.push("", "此邮件由 Campus Hub 自动发送。若你不希望接收邮件提醒，可后续增加邮件通知开关。");

  return sendEmail({
    to: recipientEmail,
    subject: `[Campus Hub] ${notification.title}`,
    text: textParts.join("\n"),
    html: `
      <div style="font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #16324f; line-height: 1.75;">
        <p>你好，${notification.recipient.name ?? "同学"}：</p>
        <p>你收到了一条新的站内通知：<strong>${notification.title}</strong></p>
        <p>触发来源：${actorName}</p>
        <p>通知时间：${notification.createdAt.toLocaleString("zh-CN", { hour12: false })}</p>
        ${notification.content ? `<p>通知内容：${notification.content}</p>` : ""}
        ${absoluteLink ? `<p><a href="${absoluteLink}">点击查看详情</a></p>` : ""}
        <p style="color: #64748b;">此邮件由 Campus Hub 自动发送。</p>
      </div>
    `,
  });
}

async function dispatchNotificationEmails(
  items: Array<{
    recipient: NotificationRecipient;
    actor: { name: string | null; email: string | null } | null;
    type: string;
    title: string;
    content: string | null;
    link: string | null;
    createdAt: Date;
  }>,
) {
  const results = await Promise.allSettled(items.map((item) => deliverNotificationEmail(item)));

  results.forEach((result) => {
    if (result.status === "rejected") {
      console.error("通知邮件发送失败", result.reason);
    }
  });
}

// 创建单条站内通知，并尝试同步发送邮件提醒。
export async function createNotification(input: CreateNotificationInput) {
  const created = await prisma.notification.create({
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
      content: true,
      link: true,
      recipient: {
        select: {
          email: true,
          emailVerifiedAt: true,
          name: true,
          emailNotificationsEnabled: true,
          questionEmailNotificationsEnabled: true,
          activityEmailNotificationsEnabled: true,
          partnerEmailNotificationsEnabled: true,
          mapEmailNotificationsEnabled: true,
          systemEmailNotificationsEnabled: true,
        },
      },
      actor: {
        select: {
          email: true,
          name: true,
        },
      },
    },
  });

  await dispatchNotificationEmails([created]);

  return {
    id: created.id,
    userId: created.userId,
    type: created.type,
    title: created.title,
    createdAt: created.createdAt,
  };
}

// 批量创建通知（会自动过滤无效项），并在创建后统一同步邮件。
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
        select: {
          id: true,
          recipient: {
            select: {
              email: true,
              emailVerifiedAt: true,
              name: true,
              emailNotificationsEnabled: true,
              questionEmailNotificationsEnabled: true,
              activityEmailNotificationsEnabled: true,
              partnerEmailNotificationsEnabled: true,
              mapEmailNotificationsEnabled: true,
              systemEmailNotificationsEnabled: true,
            },
          },
          actor: {
            select: {
              email: true,
              name: true,
            },
          },
          type: true,
          title: true,
          content: true,
          link: true,
          createdAt: true,
        },
      }),
    ),
  );

  await dispatchNotificationEmails(created);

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
