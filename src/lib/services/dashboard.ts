import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

type DashboardTodo = {
  unansweredMyQuestions: number;
  upcomingMyRegistrations: number;
  pendingReceivedApplications: number;
  pendingMyApplications: number;
};

type CommunityEvent = {
  id: string;
  type: string;
  title: string;
  description: string;
  href: string;
  createdAt: Date;
};

function getDisplayUserName(user: { name: string | null; email: string | null } | null | undefined) {
  return user?.name ?? user?.email ?? "匿名用户";
}

function buildMapLocationLabel(item: {
  locationType: "MAP_POINT" | "CANTEEN_WINDOW";
  address: string | null;
  canteenName: string | null;
  canteenFloor: string | null;
  canteenWindow: string | null;
}) {
  if (
    item.locationType === "CANTEEN_WINDOW" &&
    item.canteenName &&
    item.canteenFloor &&
    item.canteenWindow
  ) {
    return `${item.canteenName} ${item.canteenFloor} ${item.canteenWindow}`;
  }

  return item.address ?? "未填写";
}

function formatAuditAction(action: string) {
  if (action === "QUESTION_SOFT_DELETE") {
    return "管理员软删除了一条问题";
  }
  if (action === "ANSWER_SOFT_DELETE") {
    return "管理员软删除了一条回答";
  }
  if (action === "ACTIVITY_HIDE") {
    return "管理员隐藏了一场活动";
  }
  if (action === "ACTIVITY_SHOW") {
    return "管理员恢复了一场活动";
  }
  return `管理员执行了 ${action}`;
}

function createEventId(prefix: string, id: string) {
  return `${prefix}:${id}`;
}

function readGroupedCount(value: true | { _all?: number } | undefined) {
  if (value && typeof value === "object" && "_all" in value) {
    return value._all ?? 0;
  }

  return 0;
}

// 读取首页驾驶舱数据，聚合系统概览、最新动态、社区活跃度与个人待办。
export async function getDashboardData(userId?: string, role?: Role) {
  const canViewModeration = role === "ADMIN";
  const [
    questionCount,
    answerCount,
    activityCount,
    partnerPostCount,
    mapPlaceCount,
    deletedQuestionCount,
    deletedAnswerCount,
    hiddenActivityCount,
    auditCount,
    latestQuestions,
    latestActivities,
    latestPartnerPosts,
    latestMapPlaces,
    latestAnswers,
    latestRegistrations,
    latestApplications,
    latestMapReviews,
    latestAuditLogs,
    topTags,
    questionAuthorCounts,
    answerAuthorCounts,
    activityOrganizerCounts,
    partnerOwnerCounts,
    mapReviewUserCounts,
  ] = await prisma.$transaction([
    prisma.question.count({ where: { deletedAt: null } }),
    prisma.answer.count({ where: { deletedAt: null } }),
    prisma.activity.count({ where: { isHidden: false } }),
    prisma.partnerPost.count(),
    prisma.mapPlace.count(),
    prisma.question.count({ where: { deletedAt: { not: null } } }),
    prisma.answer.count({ where: { deletedAt: { not: null } } }),
    prisma.activity.count({ where: { isHidden: true } }),
    prisma.adminAuditLog.count(),
    prisma.question.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        createdAt: true,
        author: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.activity.findMany({
      where: { isHidden: false },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        startAt: true,
        endAt: true,
        location: true,
      },
    }),
    prisma.partnerPost.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        type: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.mapPlace.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        locationType: true,
        address: true,
        canteenName: true,
        canteenFloor: true,
        canteenWindow: true,
        createdAt: true,
        category: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.answer.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: {
          select: {
            name: true,
            email: true,
          },
        },
        question: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    }),
    prisma.activityRegistration.findMany({
      where: { status: "REGISTERED" },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        updatedAt: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        activity: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    }),
    prisma.partnerApplication.findMany({
      where: {
        status: {
          in: ["PENDING", "WAITLIST", "ACCEPTED"],
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        status: true,
        updatedAt: true,
        applicant: {
          select: {
            name: true,
            email: true,
          },
        },
        post: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    }),
    prisma.mapReview.findMany({
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        type: true,
        rating: true,
        updatedAt: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        place: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        createdAt: true,
        actor: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.tag.findMany({
      take: 8,
      orderBy: {
        questionTags: {
          _count: "desc",
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            questionTags: true,
          },
        },
      },
    }),
    prisma.question.groupBy({
      by: ["authorId"],
      where: { deletedAt: null },
      orderBy: { authorId: "asc" },
      _count: { _all: true },
    }),
    prisma.answer.groupBy({
      by: ["authorId"],
      where: { deletedAt: null },
      orderBy: { authorId: "asc" },
      _count: { _all: true },
    }),
    prisma.activity.groupBy({
      by: ["organizerId"],
      where: { isHidden: false },
      orderBy: { organizerId: "asc" },
      _count: { _all: true },
    }),
    prisma.partnerPost.groupBy({
      by: ["ownerId"],
      orderBy: { ownerId: "asc" },
      _count: { _all: true },
    }),
    prisma.mapReview.groupBy({
      by: ["userId"],
      orderBy: { userId: "asc" },
      _count: { _all: true },
    }),
  ]);

  const questionIds = latestQuestions.map((item) => item.id);
  const latestQuestionAnswerCounts =
    questionIds.length === 0
      ? []
      : await prisma.answer.groupBy({
          by: ["questionId"],
          where: {
            questionId: { in: questionIds },
            deletedAt: null,
          },
          _count: {
            _all: true,
          },
        });

  const answerCountMap = new Map(
    latestQuestionAnswerCounts.map((item) => [item.questionId, item._count._all]),
  );

  const activityIds = latestActivities.map((item) => item.id);
  const latestActivityRegistrationCounts =
    activityIds.length === 0
      ? []
      : await prisma.activityRegistration.groupBy({
          by: ["activityId"],
          where: {
            activityId: { in: activityIds },
            status: "REGISTERED",
          },
          _count: { _all: true },
        });

  const registrationCountMap = new Map(
    latestActivityRegistrationCounts.map((item) => [item.activityId, item._count._all]),
  );

  let todo: DashboardTodo | null = null;

  if (userId) {
    const myQuestionIds = await prisma.question.findMany({
      where: {
        authorId: userId,
        deletedAt: null,
      },
      select: { id: true },
    });

    const myQuestionIdValues = myQuestionIds.map((item) => item.id);
    const myAnsweredQuestionIds =
      myQuestionIdValues.length === 0
        ? []
        : await prisma.answer.groupBy({
            by: ["questionId"],
            where: {
              questionId: { in: myQuestionIdValues },
              deletedAt: null,
            },
          });

    const answeredQuestionIdSet = new Set(myAnsweredQuestionIds.map((item) => item.questionId));
    const unansweredMyQuestions = myQuestionIdValues.filter(
      (questionId) => !answeredQuestionIdSet.has(questionId),
    ).length;

    const [upcomingMyRegistrations, pendingReceivedApplications, pendingMyApplications] =
      await prisma.$transaction([
        prisma.activityRegistration.count({
          where: {
            userId,
            status: "REGISTERED",
            activity: {
              endAt: {
                gt: new Date(),
              },
            },
          },
        }),
        prisma.partnerApplication.count({
          where: {
            status: {
              in: ["PENDING", "WAITLIST"],
            },
            post: {
              ownerId: userId,
            },
          },
        }),
        prisma.partnerApplication.count({
          where: {
            applicantId: userId,
            status: {
              in: ["PENDING", "WAITLIST"],
            },
          },
        }),
      ]);

    todo = {
      unansweredMyQuestions,
      upcomingMyRegistrations,
      pendingReceivedApplications,
      pendingMyApplications,
    };
  }

  const activeScoreMap = new Map<string, number>();

  for (const item of questionAuthorCounts) {
    activeScoreMap.set(item.authorId, (activeScoreMap.get(item.authorId) ?? 0) + readGroupedCount(item._count) * 3);
  }
  for (const item of answerAuthorCounts) {
    activeScoreMap.set(item.authorId, (activeScoreMap.get(item.authorId) ?? 0) + readGroupedCount(item._count) * 2);
  }
  for (const item of activityOrganizerCounts) {
    activeScoreMap.set(
      item.organizerId,
      (activeScoreMap.get(item.organizerId) ?? 0) + readGroupedCount(item._count) * 2,
    );
  }
  for (const item of partnerOwnerCounts) {
    activeScoreMap.set(item.ownerId, (activeScoreMap.get(item.ownerId) ?? 0) + readGroupedCount(item._count) * 2);
  }
  for (const item of mapReviewUserCounts) {
    activeScoreMap.set(item.userId, (activeScoreMap.get(item.userId) ?? 0) + readGroupedCount(item._count));
  }

  const topActiveUserIds = [...activeScoreMap.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 6)
    .map((item) => item[0]);

  const activeUsers =
    topActiveUserIds.length === 0
      ? []
      : await prisma.user.findMany({
          where: {
            id: {
              in: topActiveUserIds,
            },
          },
          select: {
            id: true,
            name: true,
            email: true,
          },
        });

  const activeUserMap = new Map(activeUsers.map((item) => [item.id, item]));

  const recentEvents: CommunityEvent[] = [
    ...latestAnswers.map((item) => ({
      id: createEventId("answer", item.id),
      type: "QUESTION",
      title: `${getDisplayUserName(item.author)} 回答了问题`,
      description: `《${item.question.title}》新增回答，社区问答继续沉淀。`,
      href: `/questions/${item.question.id}`,
      createdAt: item.createdAt,
    })),
    ...latestRegistrations.map((item) => ({
      id: createEventId("registration", item.id),
      type: "ACTIVITY",
      title: `${getDisplayUserName(item.user)} 报名了活动`,
      description: `《${item.activity.title}》新增报名记录。`,
      href: `/activities`,
      createdAt: item.updatedAt,
    })),
    ...latestApplications.map((item) => ({
      id: createEventId("partner-application", item.id),
      type: "PARTNER",
      title:
        item.status === "WAITLIST"
          ? `${getDisplayUserName(item.applicant)} 加入了候补队列`
          : `${getDisplayUserName(item.applicant)} 更新了搭子申请`,
      description: `《${item.post.title}》当前状态：${item.status === "WAITLIST" ? "候补中" : item.status === "ACCEPTED" ? "已通过" : "待处理"}`,
      href: `/partners/${item.post.id}`,
      createdAt: item.updatedAt,
    })),
    ...latestMapReviews.map((item) => ({
      id: createEventId("map-review", item.id),
      type: "MAP",
      title: `${getDisplayUserName(item.user)} 更新了地点评价`,
      description: `《${item.place.title}》收到${item.type === "RECOMMEND" ? "推荐" : "避雷"}评价，评分 ${item.rating}/5。`,
      href: `/map`,
      createdAt: item.updatedAt,
    })),
    ...(canViewModeration
      ? latestAuditLogs.map((item) => ({
          id: createEventId("audit", item.id),
          type: "ADMIN",
          title: `${getDisplayUserName(item.actor)} 执行了治理动作`,
          description: `${formatAuditAction(item.action)}，目标类型：${item.targetType}。`,
          href: "/admin",
          createdAt: item.createdAt,
        }))
      : []),
  ]
    .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
    .slice(0, 12);

  return {
    metrics: {
      questionCount,
      answerCount,
      activityCount,
      partnerPostCount,
      mapPlaceCount,
    },
    latest: {
      questions: latestQuestions.map((item) => ({
        ...item,
        answerCount: answerCountMap.get(item.id) ?? 0,
      })),
      activities: latestActivities.map((item) => ({
        ...item,
        registeredCount: registrationCountMap.get(item.id) ?? 0,
      })),
      partnerPosts: latestPartnerPosts,
      mapPlaces: latestMapPlaces.map((item) => ({
        ...item,
        locationLabel: buildMapLocationLabel(item),
      })),
    },
    community: {
      hotTags: topTags
        .filter((item) => item._count.questionTags > 0)
        .map((item) => ({
          id: item.id,
          name: item.name,
          slug: item.slug,
          questionCount: item._count.questionTags,
        })),
      activeUsers: topActiveUserIds
        .map((id) => activeUserMap.get(id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .map((item) => ({
          id: item.id,
          name: item.name,
          email: item.email,
          score: activeScoreMap.get(item.id) ?? 0,
        })),
      recentEvents,
      moderation: canViewModeration
        ? {
            deletedQuestions: deletedQuestionCount,
            deletedAnswers: deletedAnswerCount,
            hiddenActivities: hiddenActivityCount,
            auditCount,
          }
        : null,
    },
    todo,
  };
}
