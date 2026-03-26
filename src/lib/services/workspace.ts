import { prisma } from "@/lib/prisma";

// 读取“我的工作台”聚合数据，集中展示我发布和我参与的核心记录。
export async function getMyWorkspaceData(userId: string) {
  const [
    accountSettings,
    myQuestions,
    myOrganizedActivities,
    myRegisteredActivities,
    myPartnerPosts,
    myPartnerApplications,
    myMapPlaces,
  ] = await prisma.$transaction([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerifiedAt: true,
        role: true,
        emailNotificationsEnabled: true,
        questionEmailNotificationsEnabled: true,
        activityEmailNotificationsEnabled: true,
        partnerEmailNotificationsEnabled: true,
        mapEmailNotificationsEnabled: true,
        systemEmailNotificationsEnabled: true,
        createdAt: true,
        localCredential: {
          select: {
            passwordUpdatedAt: true,
          },
        },
      },
    }),
    prisma.question.findMany({
      where: {
        authorId: userId,
        deletedAt: null,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        createdAt: true,
      },
    }),
    prisma.activity.findMany({
      where: {
        organizerId: userId,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        startAt: true,
        endAt: true,
        isHidden: true,
      },
    }),
    prisma.activityRegistration.findMany({
      where: {
        userId,
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        status: true,
        updatedAt: true,
        activity: {
          select: {
            id: true,
            title: true,
            startAt: true,
            endAt: true,
          },
        },
      },
    }),
    prisma.partnerPost.findMany({
      where: {
        ownerId: userId,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        maxMembers: true,
        createdAt: true,
        type: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.partnerApplication.findMany({
      where: {
        applicantId: userId,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        status: true,
        createdAt: true,
        post: {
          select: {
            id: true,
            title: true,
            owner: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
      },
    }),
    prisma.mapPlace.findMany({
      where: {
        creatorId: userId,
      },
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

  const myQuestionIds = myQuestions.map((item) => item.id);
  const myQuestionAnswerCounts =
    myQuestionIds.length === 0
      ? []
      : await prisma.answer.groupBy({
          by: ["questionId"],
          where: {
            questionId: { in: myQuestionIds },
            deletedAt: null,
          },
          _count: { _all: true },
        });
  const questionAnswerCountMap = new Map(
    myQuestionAnswerCounts.map((item) => [item.questionId, item._count._all]),
  );

  const myPostIds = myPartnerPosts.map((item) => item.id);
  const myPostApplicationStatusCounts =
    myPostIds.length === 0
      ? []
      : await prisma.partnerApplication.groupBy({
          by: ["postId", "status"],
          where: {
            postId: { in: myPostIds },
          },
          _count: { _all: true },
        });

  const myPostCountMap = new Map<
    string,
    {
      pendingCount: number;
      acceptedCount: number;
      rejectedCount: number;
    }
  >();

  for (const item of myPostApplicationStatusCounts) {
    const current = myPostCountMap.get(item.postId) ?? {
      pendingCount: 0,
      acceptedCount: 0,
      rejectedCount: 0,
    };

    if (item.status === "PENDING") {
      current.pendingCount = item._count._all;
    } else if (item.status === "ACCEPTED") {
      current.acceptedCount = item._count._all;
    } else if (item.status === "REJECTED") {
      current.rejectedCount = item._count._all;
    }

    myPostCountMap.set(item.postId, current);
  }

  return {
    accountSettings: accountSettings
      ? {
          id: accountSettings.id,
          name: accountSettings.name,
          email: accountSettings.email,
          emailVerifiedAt: accountSettings.emailVerifiedAt,
          role: accountSettings.role,
          emailNotificationsEnabled: accountSettings.emailNotificationsEnabled,
          emailNotificationPreferences: {
            question: accountSettings.questionEmailNotificationsEnabled,
            activity: accountSettings.activityEmailNotificationsEnabled,
            partner: accountSettings.partnerEmailNotificationsEnabled,
            map: accountSettings.mapEmailNotificationsEnabled,
            system: accountSettings.systemEmailNotificationsEnabled,
          },
          hasPasswordLogin: Boolean(accountSettings.localCredential),
          passwordUpdatedAt: accountSettings.localCredential?.passwordUpdatedAt ?? null,
          createdAt: accountSettings.createdAt,
        }
      : null,
    myQuestions: myQuestions.map((item) => ({
      ...item,
      answerCount: questionAnswerCountMap.get(item.id) ?? 0,
    })),
    myOrganizedActivities,
    myRegisteredActivities,
    myPartnerPosts: myPartnerPosts.map((item) => {
      const counts = myPostCountMap.get(item.id) ?? {
        pendingCount: 0,
        acceptedCount: 0,
        rejectedCount: 0,
      };

      return {
        ...item,
        ...counts,
      };
    }),
    myPartnerApplications,
    myMapPlaces: myMapPlaces.map((item) => ({
      ...item,
      locationLabel:
        item.locationType === "CANTEEN_WINDOW" &&
        item.canteenName &&
        item.canteenFloor &&
        item.canteenWindow
          ? `${item.canteenName} ${item.canteenFloor} ${item.canteenWindow}`
          : item.address ?? "未填写位置",
    })),
  };
}
