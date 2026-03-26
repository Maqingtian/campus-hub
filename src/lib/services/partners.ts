import type { PartnerPostStatus, Role } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/services/notifications";

export type ListPartnerPostsInput = {
  page: number;
  pageSize: number;
  typeCode?: string;
  mine?: boolean;
  applied?: boolean;
  userId?: string;
};

type PartnerApplicationCount = {
  pendingCount: number;
  waitlistCount: number;
  acceptedCount: number;
  rejectedCount: number;
  withdrawnCount: number;
};

function normalizeOptionalText(value: string | null | undefined) {
  const normalized = value?.trim();
  return normalized && normalized.length > 0 ? normalized : null;
}

function getPartnerPostStatusLabel(status: PartnerPostStatus) {
  return status === "OPEN" ? "招募中" : "已关闭";
}

function getPartnerPostStatusSummary(status: PartnerPostStatus, isFull: boolean) {
  if (status === "OPEN" && isFull) {
    return "人数已满，可候补";
  }

  return getPartnerPostStatusLabel(status);
}

function buildPartnerLocationLabel(post: {
  meetingPoint: string | null;
}) {
  return post.meetingPoint ?? "未填写线下集合地点";
}

function buildPartnerScheduleLabel(post: {
  scheduleText: string | null;
}) {
  return post.scheduleText ?? "未填写时间安排";
}

function buildPartnerContactLabel(post: {
  contactNote: string | null;
}) {
  return post.contactNote ?? "站内信沟通";
}

function createEmptyApplicationCount(): PartnerApplicationCount {
  return {
    pendingCount: 0,
    waitlistCount: 0,
    acceptedCount: 0,
    rejectedCount: 0,
    withdrawnCount: 0,
  };
}

function mapPartnerApplicationCounts(
  rows: Array<{
    postId: string;
    status: "PENDING" | "WAITLIST" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
    _count: {
      _all: number;
    };
  }>,
) {
  const countMap = new Map<string, PartnerApplicationCount>();

  for (const item of rows) {
    const current = countMap.get(item.postId) ?? createEmptyApplicationCount();

    if (item.status === "PENDING") {
      current.pendingCount = item._count._all;
    } else if (item.status === "WAITLIST") {
      current.waitlistCount = item._count._all;
    } else if (item.status === "ACCEPTED") {
      current.acceptedCount = item._count._all;
    } else if (item.status === "REJECTED") {
      current.rejectedCount = item._count._all;
    } else if (item.status === "WITHDRAWN") {
      current.withdrawnCount = item._count._all;
    }

    countMap.set(item.postId, current);
  }

  return countMap;
}

// 人数已满但仍开放招募时，新的申请进入候补队列。
function resolveInitialApplicationStatus(isFull: boolean) {
  return isFull ? "WAITLIST" : "PENDING";
}

// 查询可用搭子类型。
export async function listPartnerTypes() {
  return prisma.partnerType.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      sortOrder: true,
    },
  });
}

// 分页查询搭子需求，可按类型、我发布或我申请筛选。
export async function listPartnerPosts(input: ListPartnerPostsInput) {
  const { page, pageSize, typeCode, mine, applied, userId } = input;
  const skip = (page - 1) * pageSize;

  if ((mine || applied) && !userId) {
    throw new AppError("未登录", "UNAUTHORIZED", 401);
  }

  const where: Prisma.PartnerPostWhereInput = {};

  if (typeCode) {
    where.type = { code: typeCode };
  }

  if (mine) {
    where.ownerId = userId;
  } else if (applied) {
    where.applications = {
      some: {
        applicantId: userId,
      },
    };
  } else {
    where.status = "OPEN";
  }

  const [total, items] = await prisma.$transaction([
    prisma.partnerPost.count({ where }),
    prisma.partnerPost.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        meetingPoint: true,
        scheduleText: true,
        contactNote: true,
        ownerId: true,
        maxMembers: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        type: {
          select: {
            code: true,
            name: true,
          },
        },
        owner: {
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
  const applicationCountRows =
    ids.length === 0
      ? []
      : await prisma.partnerApplication.groupBy({
          by: ["postId", "status"],
          where: {
            postId: { in: ids },
          },
          _count: { _all: true },
        });

  const myApplications =
    ids.length === 0 || !userId
      ? []
      : await prisma.partnerApplication.findMany({
          where: { postId: { in: ids }, applicantId: userId },
          select: { postId: true, status: true },
        });

  const countMap = mapPartnerApplicationCounts(applicationCountRows);
  const myMap = new Map(myApplications.map((item) => [item.postId, item.status]));

  return {
    total,
    page,
    pageSize,
    items: items.map((item) => {
      const counts = countMap.get(item.id) ?? createEmptyApplicationCount();
      const isFull = item.maxMembers !== null && counts.acceptedCount >= item.maxMembers;

      return {
        ...item,
        locationLabel: buildPartnerLocationLabel(item),
        scheduleLabel: buildPartnerScheduleLabel(item),
        contactLabel: buildPartnerContactLabel(item),
        statusLabel: getPartnerPostStatusSummary(item.status, isFull),
        applicationCount:
          counts.pendingCount + counts.waitlistCount + counts.acceptedCount + counts.rejectedCount,
        ...counts,
        isFull,
        myApplicationStatus: myMap.get(item.id) ?? null,
      };
    }),
  };
}

// 查询搭子需求详情。
export async function getPartnerPostDetail(postId: string, userId?: string, role?: Role) {
  const post = await prisma.partnerPost.findUnique({
    where: { id: postId },
    select: {
      id: true,
      typeId: true,
      title: true,
      content: true,
      meetingPoint: true,
      scheduleText: true,
      contactNote: true,
      ownerId: true,
      maxMembers: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      type: {
        select: {
          code: true,
          name: true,
        },
      },
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!post) {
    throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
  }

  const canViewApplications = Boolean(userId && (userId === post.ownerId || role === "ADMIN"));

  const applicationRows = await prisma.partnerApplication.findMany({
    where: { postId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      message: true,
      applicantId: true,
      reviewedAt: true,
      reviewedById: true,
      createdAt: true,
      updatedAt: true,
      applicant: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  const counts = applicationRows.reduce<PartnerApplicationCount>((current, item) => {
    if (item.status === "PENDING") {
      current.pendingCount += 1;
    } else if (item.status === "WAITLIST") {
      current.waitlistCount += 1;
    } else if (item.status === "ACCEPTED") {
      current.acceptedCount += 1;
    } else if (item.status === "REJECTED") {
      current.rejectedCount += 1;
    } else if (item.status === "WITHDRAWN") {
      current.withdrawnCount += 1;
    }
    return current;
  }, createEmptyApplicationCount());

  const myApplication = !userId
    ? null
    : await prisma.partnerApplication.findUnique({
        where: {
          postId_applicantId: {
            postId,
            applicantId: userId,
          },
        },
        select: {
          id: true,
          status: true,
          message: true,
          createdAt: true,
          updatedAt: true,
        },
      });

  const isFull = post.maxMembers !== null && counts.acceptedCount >= post.maxMembers;

  return {
    ...post,
    locationLabel: buildPartnerLocationLabel(post),
    scheduleLabel: buildPartnerScheduleLabel(post),
    contactLabel: buildPartnerContactLabel(post),
    acceptedCount: counts.acceptedCount,
    pendingCount: counts.pendingCount,
    waitlistCount: counts.waitlistCount,
    rejectedCount: counts.rejectedCount,
    withdrawnCount: counts.withdrawnCount,
    applicationCount:
      counts.pendingCount + counts.waitlistCount + counts.acceptedCount + counts.rejectedCount,
    isFull,
    remainingSlots: post.maxMembers === null ? null : Math.max(post.maxMembers - counts.acceptedCount, 0),
    myApplication,
    acceptedMembers: canViewApplications
      ? applicationRows
          .filter((item) => item.status === "ACCEPTED")
          .map((item) => ({
            id: item.id,
            applicantId: item.applicantId,
            createdAt: item.createdAt,
            applicant: item.applicant,
          }))
      : null,
    applications: canViewApplications ? applicationRows : null,
  };
}

// 创建搭子需求。
export async function createPartnerPost(
  ownerId: string,
  payload: {
    typeCode: string;
    title: string;
    content: string;
    meetingPoint?: string;
    scheduleText?: string;
    contactNote?: string;
    maxMembers?: number;
  },
) {
  const type = await prisma.partnerType.findFirst({
    where: {
      code: payload.typeCode,
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (!type) {
    throw new AppError("搭子类型不存在", "NOT_FOUND", 404);
  }

  return prisma.partnerPost.create({
    data: {
      typeId: type.id,
      ownerId,
      title: payload.title,
      content: payload.content,
      meetingPoint: normalizeOptionalText(payload.meetingPoint),
      scheduleText: normalizeOptionalText(payload.scheduleText),
      contactNote: normalizeOptionalText(payload.contactNote),
      maxMembers: payload.maxMembers,
    },
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
    },
  });
}

// 更新搭子需求，仅发布者或管理员可执行。
export async function updatePartnerPost(
  postId: string,
  actorId: string,
  actorRole: Role,
  payload: {
    typeCode?: string;
    title?: string;
    content?: string;
    meetingPoint?: string | null;
    scheduleText?: string | null;
    contactNote?: string | null;
    maxMembers?: number | null;
    status?: PartnerPostStatus;
  },
) {
  const existing = await prisma.partnerPost.findUnique({
    where: { id: postId },
    select: { id: true, ownerId: true },
  });

  if (!existing) {
    throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
  }

  if (existing.ownerId !== actorId && actorRole !== "ADMIN") {
    throw new AppError("无权限修改该搭子需求", "FORBIDDEN", 403);
  }

  let typeId: string | undefined;

  if (payload.typeCode) {
    const type = await prisma.partnerType.findFirst({
      where: {
        code: payload.typeCode,
        isActive: true,
      },
      select: { id: true },
    });

    if (!type) {
      throw new AppError("搭子类型不存在", "NOT_FOUND", 404);
    }

    typeId = type.id;
  }

  return prisma.partnerPost.update({
    where: { id: postId },
    data: {
      title: payload.title,
      content: payload.content,
      meetingPoint:
        payload.meetingPoint === undefined ? undefined : normalizeOptionalText(payload.meetingPoint),
      scheduleText:
        payload.scheduleText === undefined ? undefined : normalizeOptionalText(payload.scheduleText),
      contactNote:
        payload.contactNote === undefined ? undefined : normalizeOptionalText(payload.contactNote),
      maxMembers: payload.maxMembers,
      status: payload.status,
      ...(typeId ? { typeId } : {}),
    },
    select: {
      id: true,
      title: true,
      status: true,
      updatedAt: true,
    },
  });
}

// 申请加入搭子需求，撤回后的申请可重新提交。
export async function createPartnerApplication(postId: string, applicantId: string, message?: string) {
  const post = await prisma.partnerPost.findUnique({
    where: { id: postId },
    select: {
      id: true,
      title: true,
      ownerId: true,
      maxMembers: true,
      status: true,
    },
  });

  if (!post) {
    throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
  }

  if (post.ownerId === applicantId) {
    throw new AppError("不能申请自己发布的搭子需求", "FORBIDDEN", 403);
  }

  if (post.status !== "OPEN") {
    throw new AppError("该搭子需求已关闭", "CONFLICT", 409);
  }

  const acceptedCount = post.maxMembers
    ? await prisma.partnerApplication.count({
        where: {
          postId,
          status: "ACCEPTED",
        },
      })
    : 0;
  const isFull = post.maxMembers !== null && acceptedCount >= post.maxMembers;
  const initialStatus = resolveInitialApplicationStatus(isFull);

  const existingApplication = await prisma.partnerApplication.findUnique({
    where: {
      postId_applicantId: {
        postId,
        applicantId,
      },
    },
    select: {
      id: true,
      status: true,
    },
  });

  let application:
    | {
        id: string;
        postId: string;
        applicantId: string;
        status: "PENDING" | "WAITLIST" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
        createdAt: Date;
      }
    | undefined;

  if (existingApplication) {
    if (existingApplication.status !== "WITHDRAWN") {
      throw new AppError("你已申请过该搭子需求", "CONFLICT", 409);
    }

    application = await prisma.partnerApplication.update({
      where: {
        id: existingApplication.id,
      },
      data: {
        status: initialStatus,
        message: normalizeOptionalText(message),
        reviewedAt: null,
        reviewedById: null,
      },
      select: {
        id: true,
        postId: true,
        applicantId: true,
        status: true,
        createdAt: true,
      },
    });
  } else {
    application = await prisma.partnerApplication.create({
      data: {
        postId,
        applicantId,
        message: normalizeOptionalText(message),
        status: initialStatus,
      },
      select: {
        id: true,
        postId: true,
        applicantId: true,
        status: true,
        createdAt: true,
      },
    });
  }

  // 申请创建后通知需求发布者。
  await createNotification({
    userId: post.ownerId,
    actorId: applicantId,
    type: "PARTNER_APPLICATION_RECEIVED",
    title: "你的搭子需求收到了新申请",
    content:
      application.status === "WAITLIST"
        ? `《${post.title}》有同学加入候补队列`
        : `《${post.title}》有同学申请加入`,
    link: `/partners/${postId}`,
    payload: {
      postId,
      applicationId: application.id,
      status: application.status,
    },
  });

  if (application.status === "WAITLIST") {
    await createNotification({
      userId: applicantId,
      type: "PARTNER_APPLICATION_WAITLISTED",
      title: "你已加入搭子候补列表",
      content: `《${post.title}》当前人数已满，你的申请已进入候补队列`,
      link: `/partners/${postId}`,
      payload: {
        postId,
        applicationId: application.id,
        status: application.status,
      },
    });
  }

  return application;
}

// 撤回当前用户的搭子申请。
export async function withdrawPartnerApplication(postId: string, applicantId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const post = await tx.partnerPost.findUnique({
      where: { id: postId },
      select: {
        id: true,
        title: true,
        ownerId: true,
      },
    });

    if (!post) {
      throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
    }

    const application = await tx.partnerApplication.findUnique({
      where: {
        postId_applicantId: {
          postId,
          applicantId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!application) {
      throw new AppError("申请不存在", "NOT_FOUND", 404);
    }

    if (application.status === "WITHDRAWN") {
      return {
        id: application.id,
        status: "WITHDRAWN" as const,
        ownerId: post.ownerId,
        postTitle: post.title,
      };
    }

    if (application.status === "REJECTED") {
      throw new AppError("已被拒绝的申请无需撤回", "CONFLICT", 409);
    }

    const updated = await tx.partnerApplication.update({
      where: {
        id: application.id,
      },
      data: {
        status: "WITHDRAWN",
        reviewedAt: null,
        reviewedById: null,
      },
      select: {
        id: true,
        status: true,
      },
    });

    return {
      ...updated,
      ownerId: post.ownerId,
      postTitle: post.title,
    };
  });

  await createNotification({
    userId: result.ownerId,
    actorId: applicantId,
    type: "PARTNER_APPLICATION_WITHDRAWN",
    title: "有一条搭子申请被撤回",
    content: `《${result.postTitle}》的申请已被对方撤回`,
    link: `/partners/${postId}`,
    payload: {
      postId,
      status: result.status,
    },
  });

  return {
    id: result.id,
    status: result.status,
  };
}

// 查询收到的申请，仅需求发布者或管理员可执行。
export async function listReceivedApplications(postId: string, viewerId: string, viewerRole: Role) {
  const post = await prisma.partnerPost.findUnique({
    where: { id: postId },
    select: { id: true, ownerId: true },
  });

  if (!post) {
    throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
  }

  if (post.ownerId !== viewerId && viewerRole !== "ADMIN") {
    throw new AppError("无权限查看该申请列表", "FORBIDDEN", 403);
  }

  return prisma.partnerApplication.findMany({
    where: { postId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      postId: true,
      applicantId: true,
      message: true,
      status: true,
      reviewedAt: true,
      reviewedById: true,
      createdAt: true,
      updatedAt: true,
      applicant: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
  });
}

// 审核申请状态，允许待处理或候补中的申请流转为通过/拒绝。
export async function reviewPartnerApplication(
  postId: string,
  applicationId: string,
  reviewerId: string,
  reviewerRole: Role,
  status: "ACCEPTED" | "REJECTED",
) {
  const result = await prisma.$transaction(async (tx) => {
    const post = await tx.partnerPost.findUnique({
      where: { id: postId },
      select: {
        id: true,
        title: true,
        ownerId: true,
        maxMembers: true,
        status: true,
      },
    });

    if (!post) {
      throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
    }

    if (post.ownerId !== reviewerId && reviewerRole !== "ADMIN") {
      throw new AppError("无权限处理该申请", "FORBIDDEN", 403);
    }

    const application = await tx.partnerApplication.findFirst({
      where: {
        id: applicationId,
        postId,
      },
      select: {
        id: true,
        status: true,
        applicantId: true,
      },
    });

    if (!application) {
      throw new AppError("申请不存在", "NOT_FOUND", 404);
    }

    if (application.status !== "PENDING" && application.status !== "WAITLIST") {
      throw new AppError("只有待处理或候补中的申请可以审核", "CONFLICT", 409);
    }

    if (status === "ACCEPTED" && post.maxMembers) {
      const acceptedCount = await tx.partnerApplication.count({
        where: {
          postId,
          status: "ACCEPTED",
        },
      });

      if (acceptedCount >= post.maxMembers) {
        throw new AppError("该搭子需求人数已满", "CONFLICT", 409);
      }
    }

    const updated = await tx.partnerApplication.update({
      where: { id: applicationId },
      data: {
        status,
        reviewedAt: new Date(),
        reviewedById: reviewerId,
      },
      select: {
        id: true,
        postId: true,
        status: true,
        reviewedAt: true,
        reviewedById: true,
      },
    });

    return {
      updated,
      applicantId: application.applicantId,
      postTitle: post.title,
      previousStatus: application.status,
    };
  });

  // 审核完成后通知申请人。
  await createNotification({
    userId: result.applicantId,
    actorId: reviewerId,
    type: "PARTNER_APPLICATION_REVIEWED",
    title:
      status === "ACCEPTED"
        ? result.previousStatus === "WAITLIST"
          ? "你的搭子候补已转为通过"
          : "你的搭子申请已通过"
        : "你的搭子申请被拒绝",
    content: `《${result.postTitle}》申请结果：${
      status === "ACCEPTED"
        ? result.previousStatus === "WAITLIST"
          ? "候补转正"
          : "通过"
        : "拒绝"
    }`,
    link: `/partners/${postId}`,
    payload: {
      postId,
      applicationId,
      status,
    },
  });

  return result.updated;
}
