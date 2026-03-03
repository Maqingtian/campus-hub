import { prisma } from "@/lib/prisma";

type DashboardTodo = {
  unansweredMyQuestions: number;
  upcomingMyRegistrations: number;
  pendingReceivedApplications: number;
  pendingMyApplications: number;
};

// 读取首页驾驶舱数据，聚合各模块核心指标与近期动态。
export async function getDashboardData(userId?: string) {
  const [
    questionCount,
    answerCount,
    activityCount,
    partnerPostCount,
    mapPlaceCount,
    latestQuestions,
    latestActivities,
    latestPartnerPosts,
    latestMapPlaces,
  ] = await prisma.$transaction([
    prisma.question.count({ where: { deletedAt: null } }),
    prisma.answer.count({ where: { deletedAt: null } }),
    prisma.activity.count({ where: { isHidden: false } }),
    prisma.partnerPost.count(),
    prisma.mapPlace.count(),
    prisma.question.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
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
      take: 5,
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
      take: 5,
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
      take: 5,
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

    const [
      upcomingMyRegistrations,
      pendingReceivedApplications,
      pendingMyApplications,
    ] = await prisma.$transaction([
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
          status: "PENDING",
          post: {
            ownerId: userId,
          },
        },
      }),
      prisma.partnerApplication.count({
        where: {
          applicantId: userId,
          status: "PENDING",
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
        locationLabel:
          item.locationType === "CANTEEN_WINDOW" &&
          item.canteenName &&
          item.canteenFloor &&
          item.canteenWindow
            ? `${item.canteenName} ${item.canteenFloor} ${item.canteenWindow}`
            : item.address ?? "未填写",
      })),
    },
    todo,
  };
}
