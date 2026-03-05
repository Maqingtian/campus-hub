import type { ApplicationStatus, PartnerPostStatus, Role } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/services/notifications";

export type ListPartnerPostsInput = {
  page: number;
  pageSize: number;
  typeCode?: string;
  mine?: boolean;
  userId?: string;
};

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

// 分页查询搭子需求，可按类型筛选。
export async function listPartnerPosts(input: ListPartnerPostsInput) {
  const { page, pageSize, typeCode, mine, userId } = input;
  const skip = (page - 1) * pageSize;

  const where: Prisma.PartnerPostWhereInput = {};

  if (typeCode) {
    where.type = { code: typeCode };
  }

  if (mine) {
    if (!userId) {
      throw new AppError("未登录", "UNAUTHORIZED", 401);
    }

    where.ownerId = userId;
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
          by: ["postId"],
          where: { postId: { in: ids } },
          _count: { _all: true },
        });

  const myApplications =
    ids.length === 0 || !userId
      ? []
      : await prisma.partnerApplication.findMany({
          where: { postId: { in: ids }, applicantId: userId },
          select: { postId: true, status: true },
        });

  const countMap = new Map(applicationCountRows.map((item) => [item.postId, item._count._all]));
  const myMap = new Map(myApplications.map((item) => [item.postId, item.status]));

  return {
    total,
    page,
    pageSize,
    items: items.map((item) => ({
      ...item,
      applicationCount: countMap.get(item.id) ?? 0,
      myApplicationStatus: myMap.get(item.id) ?? null,
    })),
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

  const receivedApplications = canViewApplications
    ? await prisma.partnerApplication.findMany({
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
      })
    : [];

  const acceptedCount = await prisma.partnerApplication.count({
    where: {
      postId,
      status: "ACCEPTED",
    },
  });

  return {
    ...post,
    acceptedCount,
    myApplication,
    applications: canViewApplications ? receivedApplications : null,
  };
}

// 创建搭子需求。
export async function createPartnerPost(
  ownerId: string,
  payload: {
    typeCode: string;
    title: string;
    content: string;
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

// 申请加入搭子需求。
export async function createPartnerApplication(postId: string, applicantId: string, message?: string) {
  const post = await prisma.partnerPost.findUnique({
    where: { id: postId },
    select: {
      id: true,
      title: true,
      ownerId: true,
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

  try {
    const application = await prisma.partnerApplication.create({
      data: {
        postId,
        applicantId,
        message,
      },
      select: {
        id: true,
        postId: true,
        applicantId: true,
        status: true,
        createdAt: true,
      },
    });

    // 申请创建后通知需求发布者。
    await createNotification({
      userId: post.ownerId,
      actorId: applicantId,
      type: "PARTNER_APPLICATION_RECEIVED",
      title: "你的搭子需求收到了新申请",
      content: `《${post.title}》有同学申请加入`,
      link: `/partners/${postId}`,
      payload: {
        postId,
        applicationId: application.id,
      },
    });

    return application;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError("你已申请过该搭子需求", "CONFLICT", 409);
    }

    throw error;
  }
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

// 审核申请状态，仅允许 PENDING -> ACCEPTED/REJECTED。
export async function reviewPartnerApplication(
  postId: string,
  applicationId: string,
  reviewerId: string,
  reviewerRole: Role,
  status: ApplicationStatus,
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

    if (application.status !== "PENDING") {
      throw new AppError("该申请已处理", "CONFLICT", 409);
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

    if (status === "ACCEPTED" && post.maxMembers) {
      const acceptedCount = await tx.partnerApplication.count({
        where: {
          postId,
          status: "ACCEPTED",
        },
      });

      if (acceptedCount >= post.maxMembers && post.status !== "CLOSED") {
        await tx.partnerPost.update({
          where: { id: postId },
          data: { status: "CLOSED" },
        });
      }
    }

    return {
      updated,
      applicantId: application.applicantId,
      postTitle: post.title,
    };
  });

  // 审核完成后通知申请人。
  await createNotification({
    userId: result.applicantId,
    actorId: reviewerId,
    type: "PARTNER_APPLICATION_REVIEWED",
    title: status === "ACCEPTED" ? "你的搭子申请已通过" : "你的搭子申请被拒绝",
    content: `《${result.postTitle}》申请结果：${status === "ACCEPTED" ? "通过" : "拒绝"}`,
    link: `/partners/${postId}`,
    payload: {
      postId,
      applicationId,
      status,
    },
  });

  return result.updated;
}
