import type { RegistrationStatus } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/services/notifications";

export type ListActivitiesInput = {
  page: number;
  pageSize: number;
  includeHidden: boolean;
  userId?: string;
};

// 分页查询活动列表，支持管理员查看隐藏活动。
export async function listActivities(input: ListActivitiesInput) {
  const { page, pageSize, includeHidden, userId } = input;
  const skip = (page - 1) * pageSize;

  const where = includeHidden ? {} : { isHidden: false };

  const [total, items] = await prisma.$transaction([
    prisma.activity.count({ where }),
    prisma.activity.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        location: true,
        startAt: true,
        endAt: true,
        capacity: true,
        organizerId: true,
        isHidden: true,
        createdAt: true,
        updatedAt: true,
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  const ids = items.map((item) => item.id);

  const registeredCountRows =
    ids.length === 0
      ? []
      : await prisma.activityRegistration.groupBy({
          by: ["activityId"],
          where: {
            activityId: { in: ids },
            status: "REGISTERED",
          },
          _count: { _all: true },
        });

  const myRegistrations =
    ids.length === 0 || !userId
      ? []
      : await prisma.activityRegistration.findMany({
          where: {
            activityId: { in: ids },
            userId,
          },
          select: {
            activityId: true,
            status: true,
          },
        });

  const registeredCountMap = new Map(
    registeredCountRows.map((item) => [item.activityId, item._count._all]),
  );
  const myRegistrationMap = new Map(myRegistrations.map((item) => [item.activityId, item.status]));

  return {
    total,
    page,
    pageSize,
    items: items.map((item) => ({
      ...item,
      registeredCount: registeredCountMap.get(item.id) ?? 0,
      myRegistrationStatus: myRegistrationMap.get(item.id) ?? null,
    })),
  };
}

// 查询活动详情。
export async function getActivityDetail(activityId: string, userId?: string, includeHidden = false) {
  const where = includeHidden
    ? { id: activityId }
    : {
        id: activityId,
        isHidden: false,
      };

  const activity = await prisma.activity.findFirst({
    where,
    select: {
      id: true,
      title: true,
      content: true,
      location: true,
      startAt: true,
      endAt: true,
      capacity: true,
      organizerId: true,
      isHidden: true,
      createdAt: true,
      updatedAt: true,
      organizer: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!activity) {
    throw new AppError("活动不存在", "NOT_FOUND", 404);
  }

  const registeredCount = await prisma.activityRegistration.count({
    where: {
      activityId,
      status: "REGISTERED",
    },
  });

  const myRegistration = !userId
    ? null
    : await prisma.activityRegistration.findUnique({
        where: {
          activityId_userId: {
            activityId,
            userId,
          },
        },
        select: { status: true },
      });

  return {
    ...activity,
    registeredCount,
    myRegistrationStatus: myRegistration?.status ?? null,
  };
}

// 创建活动。
export async function createActivity(
  organizerId: string,
  payload: {
    title: string;
    content: string;
    location: string;
    startAt: Date;
    endAt: Date;
    capacity?: number;
  },
) {
  return prisma.activity.create({
    data: {
      organizerId,
      title: payload.title,
      content: payload.content,
      location: payload.location,
      startAt: payload.startAt,
      endAt: payload.endAt,
      capacity: payload.capacity,
    },
    select: {
      id: true,
      title: true,
      createdAt: true,
    },
  });
}

// 报名活动，若已有取消记录则恢复为已报名。
export async function registerActivity(activityId: string, userId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const activity = await tx.activity.findUnique({
      where: { id: activityId },
      select: {
        id: true,
        title: true,
        organizerId: true,
        isHidden: true,
        capacity: true,
        endAt: true,
      },
    });

    if (!activity || activity.isHidden) {
      throw new AppError("活动不存在或不可报名", "NOT_FOUND", 404);
    }

    // 已结束活动不允许继续报名，避免出现历史活动新增报名记录。
    if (activity.endAt.getTime() <= Date.now()) {
      throw new AppError("活动已结束，无法报名", "CONFLICT", 409);
    }

    const existing = await tx.activityRegistration.findUnique({
      where: {
        activityId_userId: {
          activityId,
          userId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (existing?.status === "REGISTERED") {
      throw new AppError("你已报名该活动", "CONFLICT", 409);
    }

    if (activity.capacity) {
      const registeredCount = await tx.activityRegistration.count({
        where: {
          activityId,
          status: "REGISTERED",
        },
      });

      if (registeredCount >= activity.capacity) {
        throw new AppError("活动名额已满", "CONFLICT", 409);
      }
    }

    const registration = await tx.activityRegistration.upsert({
      where: {
        activityId_userId: {
          activityId,
          userId,
        },
      },
      update: {
        status: "REGISTERED",
      },
      create: {
        activityId,
        userId,
        status: "REGISTERED",
      },
      select: {
        id: true,
        activityId: true,
        userId: true,
        status: true,
        updatedAt: true,
      },
    });

    return {
      registration,
      activity,
    };
  });

  // 报名成功后向活动发布者发送通知。
  if (result.activity.organizerId !== userId) {
    await createNotification({
      userId: result.activity.organizerId,
      actorId: userId,
      type: "ACTIVITY_REGISTERED",
      title: "你的活动有新报名",
      content: `《${result.activity.title}》收到新的报名`,
      link: `/activities`,
      payload: {
        activityId,
      },
    });
  }

  return result.registration;
}

// 取消报名活动。
export async function cancelActivityRegistration(activityId: string, userId: string) {
  const existing = await prisma.activityRegistration.findUnique({
    where: {
      activityId_userId: {
        activityId,
        userId,
      },
    },
    select: {
      id: true,
      status: true,
      activity: {
        select: {
          id: true,
          title: true,
          organizerId: true,
        },
      },
    },
  });

  if (!existing || existing.status === "CANCELED") {
    throw new AppError("当前没有可取消的报名记录", "NOT_FOUND", 404);
  }

  const registration = await prisma.activityRegistration.update({
    where: {
      activityId_userId: {
        activityId,
        userId,
      },
    },
    data: {
      status: "CANCELED",
    },
    select: {
      id: true,
      activityId: true,
      userId: true,
      status: true,
      updatedAt: true,
    },
  });

  // 取消报名后向活动发布者发送通知。
  if (existing.activity.organizerId !== userId) {
    await createNotification({
      userId: existing.activity.organizerId,
      actorId: userId,
      type: "ACTIVITY_REGISTRATION_CANCELED",
      title: "你的活动有报名取消",
      content: `《${existing.activity.title}》有用户取消报名`,
      link: `/activities`,
      payload: {
        activityId,
      },
    });
  }

  return registration;
}

// 管理员设置活动可见性。
export async function setActivityVisibility(activityId: string, adminId: string, isHidden: boolean) {
  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    select: { id: true },
  });

  if (!activity) {
    throw new AppError("活动不存在", "NOT_FOUND", 404);
  }

  return prisma.activity.update({
    where: { id: activityId },
    data: {
      isHidden,
      hiddenAt: isHidden ? new Date() : null,
      hiddenById: isHidden ? adminId : null,
    },
    select: {
      id: true,
      isHidden: true,
      hiddenAt: true,
      hiddenById: true,
      updatedAt: true,
    },
  });
}

// 统一返回活动报名状态值。
export function normalizeRegistrationStatus(status: RegistrationStatus | null) {
  return status;
}
