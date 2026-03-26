import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { slugifyQuestionTag } from "@/lib/question-tags";
import { getMyWorkspaceData } from "@/lib/services/workspace";
import type {
  AiAdminReportResponse,
  AiAnswerDraftResponse,
  AiChatHistoryItem,
  AiChatResponse,
  AiCommunityBriefResponse,
  AiDraftResponse,
  AiMapPlaceSummaryResponse,
  AiNotificationDigestResponse,
  AiPartnerApplicationDraftResponse,
  AiQuestionSummaryResponse,
  AiStatus,
  AiWorkspaceBriefResponse,
} from "@/types/ai";

type DraftMode = "question" | "activity" | "partner";

type DraftInput = {
  mode: DraftMode;
  prompt: string;
  current?: {
    title?: string;
    content?: string;
    location?: string;
    meetingPoint?: string;
    scheduleText?: string;
    contactNote?: string;
    tags?: string[];
  };
};

type CommunitySnapshot = {
  metrics: {
    questionCount: number;
    activityCount: number;
    partnerCount: number;
    mapPlaceCount: number;
  };
  latestQuestions: Array<{
    title: string;
    tags: string[];
    answerCount: number;
  }>;
  upcomingActivities: Array<{
    title: string;
    location: string;
    startAt: string;
  }>;
  openPartners: Array<{
    title: string;
    type: string;
    owner: string;
  }>;
  recentPlaces: Array<{
    title: string;
    category: string;
    locationLabel: string;
  }>;
  userFocus: {
    unreadNotificationCount: number;
    myOpenPartnerCount: number;
    myUpcomingActivityCount: number;
  } | null;
};

type StructuredChatPayload = {
  reply: string;
  suggestions?: string[];
};

type StructuredQuestionDraft = {
  title?: string;
  content?: string;
  tags?: string[];
  tips?: string[];
};

type StructuredActivityDraft = {
  title?: string;
  content?: string;
  location?: string;
  tips?: string[];
};

type StructuredPartnerDraft = {
  title?: string;
  content?: string;
  meetingPoint?: string;
  scheduleText?: string;
  contactNote?: string;
  tips?: string[];
};

type StructuredCommunityBrief = {
  headline?: string;
  summary?: string;
  highlights?: string[];
  actions?: string[];
};

type StructuredAdminReport = {
  headline?: string;
  riskLevel?: "LOW" | "MEDIUM" | "HIGH";
  summary?: string;
  highlights?: string[];
  actions?: string[];
};

type StructuredMapSummary = {
  headline?: string;
  summary?: string;
  positives?: string[];
  cautions?: string[];
  fitFor?: string[];
};

type StructuredQuestionSummary = {
  headline?: string;
  summary?: string;
  consensus?: string[];
  pendingPoints?: string[];
  suggestedActions?: string[];
};

type StructuredAnswerDraft = {
  content?: string;
  highlights?: string[];
  tips?: string[];
};

type StructuredNotificationDigest = {
  headline?: string;
  summary?: string;
  priorities?: string[];
  actions?: string[];
};

type StructuredWorkspaceBrief = {
  headline?: string;
  summary?: string;
  priorities?: string[];
  actions?: string[];
};

type StructuredPartnerApplicationDraft = {
  message?: string;
  highlights?: string[];
  tips?: string[];
};

let cachedClient: OpenAI | null = null;

function getDeepSeekBaseUrl() {
  return process.env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com";
}

function getDeepSeekModel() {
  return process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";
}

function getDeepSeekApiKey() {
  return process.env.DEEPSEEK_API_KEY?.trim() || "";
}

// 统一判断 AI 是否已配置，便于页面和接口返回一致状态。
export function getAiStatus(): AiStatus {
  const apiKey = getDeepSeekApiKey();

  return {
    enabled: apiKey.length > 0,
    provider: "deepseek",
    model: getDeepSeekModel(),
    configured: apiKey.length > 0 ? ["DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"] : ["DEEPSEEK_MODEL"],
  };
}

function getDeepSeekClient() {
  const apiKey = getDeepSeekApiKey();

  if (!apiKey) {
    throw new AppError("尚未配置 DeepSeek API Key，请先在 .env 中填写 DEEPSEEK_API_KEY", "AI_NOT_CONFIGURED", 503);
  }

  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL: getDeepSeekBaseUrl(),
    });
  }

  return cachedClient;
}

function normalizeText(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().replace(/\s+\n/g, "\n").replace(/\n{3,}/g, "\n\n").slice(0, maxLength);
}

function normalizeList(value: unknown, maxItems: number, maxLength: number) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeText(item, maxLength))
    .filter((item, index, array) => item.length > 0 && array.indexOf(item) === index)
    .slice(0, maxItems);
}

function normalizeQuestionTags(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  const unique = new Map<string, string>();

  for (const item of value) {
    const name = normalizeText(item, 16);
    const slug = slugifyQuestionTag(name);
    if (!name || !slug || unique.has(slug)) {
      continue;
    }
    unique.set(slug, name);
    if (unique.size >= 5) {
      break;
    }
  }

  return Array.from(unique.values());
}

function parseJsonPayload<T>(content: string | null | undefined) {
  if (!content) {
    throw new AppError("AI 返回为空，请稍后重试", "AI_EMPTY_RESPONSE", 502);
  }

  try {
    return JSON.parse(content) as T;
  } catch {
    throw new AppError("AI 返回格式异常，请稍后重试", "AI_INVALID_RESPONSE", 502);
  }
}

function readGroupedCount(value: true | { _all?: number } | undefined) {
  if (!value || value === true) {
    return 0;
  }

  return value._all ?? 0;
}

function buildPlaceLabel(item: {
  locationType: "MAP_POINT" | "CANTEEN_WINDOW";
  address: string | null;
  canteenName: string | null;
  canteenFloor: string | null;
  canteenWindow: string | null;
}) {
  if (item.locationType === "CANTEEN_WINDOW") {
    return [item.canteenName, item.canteenFloor, item.canteenWindow].filter(Boolean).join(" ");
  }

  return item.address ?? "未填写位置";
}

async function getCommunitySnapshot(userId?: string): Promise<CommunitySnapshot> {
  const [questionCount, activityCount, partnerCount, mapPlaceCount, latestQuestions, upcomingActivities, openPartners, recentPlaces] =
    await prisma.$transaction([
      prisma.question.count({ where: { deletedAt: null } }),
      prisma.activity.count({ where: { isHidden: false } }),
      prisma.partnerPost.count({ where: { status: "OPEN" } }),
      prisma.mapPlace.count(),
      prisma.question.findMany({
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: {
          questionTags: {
            include: {
              tag: true,
            },
          },
          _count: {
            select: {
              answers: {
                where: {
                  deletedAt: null,
                },
              },
            },
          },
        },
      }),
      prisma.activity.findMany({
        where: {
          isHidden: false,
        },
        orderBy: [{ startAt: "asc" }, { createdAt: "desc" }],
        take: 5,
        select: {
          title: true,
          location: true,
          startAt: true,
        },
      }),
      prisma.partnerPost.findMany({
        where: { status: "OPEN" },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          title: true,
          type: {
            select: {
              name: true,
            },
          },
          owner: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.mapPlace.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          title: true,
          locationType: true,
          address: true,
          canteenName: true,
          canteenFloor: true,
          canteenWindow: true,
          category: {
            select: {
              name: true,
            },
          },
        },
      }),
    ]);

  const userFocus = userId
    ? await prisma.$transaction(async (tx) => {
        const [unreadNotificationCount, myOpenPartnerCount, myUpcomingActivityCount] = await Promise.all([
          tx.notification.count({
            where: {
              userId,
              isRead: false,
            },
          }),
          tx.partnerPost.count({
            where: {
              ownerId: userId,
              status: "OPEN",
            },
          }),
          tx.activityRegistration.count({
            where: {
              userId,
              status: "REGISTERED",
              activity: {
                startAt: {
                  gte: new Date(),
                },
              },
            },
          }),
        ]);

        return {
          unreadNotificationCount,
          myOpenPartnerCount,
          myUpcomingActivityCount,
        };
      })
    : null;

  return {
    metrics: {
      questionCount,
      activityCount,
      partnerCount,
      mapPlaceCount,
    },
    latestQuestions: latestQuestions.map((item) => ({
      title: item.title,
      tags: item.questionTags.map((link) => link.tag.name),
      answerCount: item._count.answers,
    })),
    upcomingActivities: upcomingActivities.map((item) => ({
      title: item.title,
      location: item.location,
      startAt: item.startAt.toISOString(),
    })),
    openPartners: openPartners.map((item) => ({
      title: item.title,
      type: item.type.name,
      owner: item.owner.name ?? item.owner.email ?? "匿名用户",
    })),
    recentPlaces: recentPlaces.map((item) => ({
      title: item.title,
      category: item.category.name,
      locationLabel: buildPlaceLabel(item),
    })),
    userFocus,
  };
}

async function getAdminGovernanceSnapshot() {
  const [questionStats, answerStats, activityStats, logs, users] = await prisma.$transaction([
    prisma.question.groupBy({
      by: ["deletedAt"],
      _count: { _all: true },
      orderBy: { deletedAt: "asc" },
    }),
    prisma.answer.groupBy({
      by: ["deletedAt"],
      _count: { _all: true },
      orderBy: { deletedAt: "asc" },
    }),
    prisma.activity.groupBy({
      by: ["isHidden"],
      _count: { _all: true },
      orderBy: { isHidden: "asc" },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        action: true,
        targetType: true,
        createdAt: true,
        actor: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        role: true,
        email: true,
        emailVerifiedAt: true,
        emailNotificationsEnabled: true,
        localCredential: {
          select: {
            id: true,
          },
        },
      },
    }),
  ]);

  return {
    questionStats: {
      active: readGroupedCount(questionStats.find((item) => item.deletedAt === null)?._count),
      deleted: readGroupedCount(questionStats.find((item) => item.deletedAt !== null)?._count),
    },
    answerStats: {
      active: readGroupedCount(answerStats.find((item) => item.deletedAt === null)?._count),
      deleted: readGroupedCount(answerStats.find((item) => item.deletedAt !== null)?._count),
    },
    activityStats: {
      visible: readGroupedCount(activityStats.find((item) => item.isHidden === false)?._count),
      hidden: readGroupedCount(activityStats.find((item) => item.isHidden === true)?._count),
    },
    recentLogs: logs.map((item) => ({
      id: item.id,
      action: item.action,
      targetType: item.targetType,
      createdAt: item.createdAt.toISOString(),
      actor: item.actor.name ?? item.actor.email ?? "匿名管理员",
    })),
    accountStats: {
      total: users.length,
      verified: users.filter((item) => item.emailVerifiedAt !== null).length,
      passwordEnabled: users.filter((item) => item.localCredential !== null).length,
      emailNotificationsEnabled: users.filter((item) => item.emailNotificationsEnabled).length,
      admins: users.filter((item) => item.role === "ADMIN").length,
    },
  };
}

async function getMapPlaceSummarySnapshot(placeId: string) {
  const [place, reviews] = await prisma.$transaction([
    prisma.mapPlace.findUnique({
      where: { id: placeId },
      select: {
        id: true,
        title: true,
        description: true,
        address: true,
        locationType: true,
        canteenName: true,
        canteenFloor: true,
        canteenWindow: true,
        category: {
          select: {
            name: true,
          },
        },
      },
    }),
    prisma.mapReview.findMany({
      where: { placeId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: {
        type: true,
        rating: true,
        content: true,
        updatedAt: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  if (!place) {
    throw new AppError("地点不存在", "NOT_FOUND", 404);
  }

  return {
    place: {
      id: place.id,
      title: place.title,
      description: place.description,
      categoryName: place.category.name,
      locationLabel:
        place.locationType === "CANTEEN_WINDOW"
          ? [place.canteenName, place.canteenFloor, place.canteenWindow].filter(Boolean).join(" ")
          : place.address ?? "未填写位置",
    },
    reviews: reviews.map((item) => ({
      type: item.type,
      rating: item.rating,
      content: item.content,
      updatedAt: item.updatedAt.toISOString(),
      user: item.user.name ?? item.user.email ?? "匿名用户",
    })),
  };
}

async function getQuestionInsightSnapshot(questionId: string) {
  const question = await prisma.question.findFirst({
    where: {
      id: questionId,
      deletedAt: null,
    },
    select: {
      id: true,
      title: true,
      content: true,
      createdAt: true,
      author: {
        select: {
          name: true,
          email: true,
        },
      },
      questionTags: {
        select: {
          tag: {
            select: {
              name: true,
            },
          },
        },
      },
      answers: {
        where: {
          deletedAt: null,
        },
        orderBy: {
          createdAt: "asc",
        },
        take: 20,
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
        },
      },
    },
  });

  if (!question) {
    throw new AppError("问题不存在", "NOT_FOUND", 404);
  }

  return {
    question: {
      id: question.id,
      title: question.title,
      content: question.content,
      createdAt: question.createdAt.toISOString(),
      author: question.author.name ?? question.author.email ?? "匿名用户",
      tags: question.questionTags.map((item) => item.tag.name),
    },
    answers: question.answers.map((item) => ({
      id: item.id,
      content: item.content,
      createdAt: item.createdAt.toISOString(),
      author: item.author.name ?? item.author.email ?? "匿名用户",
    })),
  };
}

async function getNotificationDigestSnapshot(userId: string) {
  const [items, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 15,
      select: {
        id: true,
        type: true,
        title: true,
        content: true,
        isRead: true,
        createdAt: true,
        actor: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    }),
  ]);

  const groupCount = new Map<string, number>();
  for (const item of items) {
    const prefix = item.type.split("_")[0] ?? "SYSTEM";
    groupCount.set(prefix, (groupCount.get(prefix) ?? 0) + 1);
  }

  return {
    unreadCount,
    groups: Array.from(groupCount.entries()).map(([type, count]) => ({ type, count })),
    items: items.map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      content: item.content,
      isRead: item.isRead,
      createdAt: item.createdAt.toISOString(),
      actor: item.actor?.name ?? item.actor?.email ?? "系统",
    })),
  };
}

async function getWorkspaceBriefSnapshot(userId: string) {
  const workspace = await getMyWorkspaceData(userId);

  if (!workspace.accountSettings) {
    throw new AppError("当前账号不存在，无法生成工作台简报", "NOT_FOUND", 404);
  }

  const pendingReceivedApplications = workspace.myPartnerPosts.reduce(
    (sum, item) => sum + item.pendingCount,
    0,
  );
  const unansweredQuestions = workspace.myQuestions.filter((item) => item.answerCount === 0).length;
  const pendingMyApplications = workspace.myPartnerApplications.filter(
    (item) => item.status === "PENDING",
  ).length;
  const activeRegistrations = workspace.myRegisteredActivities.filter(
    (item) => item.status === "REGISTERED",
  ).length;

  return {
    account: {
      name:
        workspace.accountSettings.name ??
        workspace.accountSettings.email ??
        "当前用户",
      role: workspace.accountSettings.role,
      emailVerified: Boolean(workspace.accountSettings.emailVerifiedAt),
      passwordEnabled: workspace.accountSettings.hasPasswordLogin,
      emailNotificationsEnabled: workspace.accountSettings.emailNotificationsEnabled,
    },
    summary: {
      questionCount: workspace.myQuestions.length,
      unansweredQuestions,
      organizedActivityCount: workspace.myOrganizedActivities.length,
      activeRegistrations,
      partnerPostCount: workspace.myPartnerPosts.length,
      pendingReceivedApplications,
      pendingMyApplications,
      mapPlaceCount: workspace.myMapPlaces.length,
    },
    latestQuestions: workspace.myQuestions.slice(0, 4).map((item) => ({
      title: item.title,
      answerCount: item.answerCount,
      createdAt: item.createdAt,
    })),
    latestPartnerPosts: workspace.myPartnerPosts.slice(0, 4).map((item) => ({
      title: item.title,
      status: item.status,
      pendingCount: item.pendingCount,
      acceptedCount: item.acceptedCount,
    })),
    latestRegistrations: workspace.myRegisteredActivities.slice(0, 4).map((item) => ({
      title: item.activity.title,
      status: item.status,
      updatedAt: item.updatedAt,
    })),
  };
}

async function getPartnerApplicationSnapshot(postId: string) {
  const post = await prisma.partnerPost.findUnique({
    where: {
      id: postId,
    },
    select: {
      id: true,
      title: true,
      content: true,
      status: true,
      maxMembers: true,
      meetingPoint: true,
      scheduleText: true,
      contactNote: true,
      type: {
        select: {
          name: true,
        },
      },
      owner: {
        select: {
          name: true,
          email: true,
        },
      },
      applications: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!post) {
    throw new AppError("搭子需求不存在", "NOT_FOUND", 404);
  }

  const acceptedCount = post.applications.filter((item) => item.status === "ACCEPTED").length;
  const pendingCount = post.applications.filter((item) => item.status === "PENDING").length;
  const waitlistCount = post.applications.filter((item) => item.status === "WAITLIST").length;

  return {
    post: {
      id: post.id,
      title: post.title,
      content: post.content,
      status: post.status,
      typeName: post.type.name,
      maxMembers: post.maxMembers,
      meetingPoint: post.meetingPoint,
      scheduleText: post.scheduleText,
      contactNote: post.contactNote,
      owner: post.owner.name ?? post.owner.email ?? "匿名用户",
      acceptedCount,
      pendingCount,
      waitlistCount,
    },
  };
}

async function requestStructuredJson(systemPrompt: string, userPrompt: string) {
  try {
    const client = getDeepSeekClient();
    const completion = await client.chat.completions.create({
      model: getDeepSeekModel(),
      temperature: 0.5,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
    });

    return completion.choices[0]?.message?.content;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError("调用 DeepSeek 失败，请检查网络、模型名或 API Key", "AI_UPSTREAM_ERROR", 502);
  }
}

// 让 AI 基于站内上下文回答问题，避免脱离社区数据空泛发挥。
export async function chatWithCommunityAssistant(
  message: string,
  history: AiChatHistoryItem[] = [],
  userId?: string,
): Promise<AiChatResponse> {
  const snapshot = await getCommunitySnapshot(userId);
  const trimmedHistory = history.slice(-6);

  const systemPrompt = [
    "你是 Campus Hub 的中文社区运营助手。",
    "你必须基于提供的社区上下文回答，不能编造站内不存在的数据。",
    "如果上下文不足，请明确说明“当前站内数据不足以判断”，并给出下一步建议。",
    "回答风格要直接、简洁、适合中文校园社区场景。",
    "你必须返回 JSON，结构为 {\"reply\": string, \"suggestions\": string[] }。",
  ].join("\n");

  const userPrompt = JSON.stringify(
    {
      task: "请根据站内上下文回答用户问题，并给出 2 到 4 条可继续追问的问题建议。",
      community: snapshot,
      history: trimmedHistory,
      question: message,
    },
    null,
    2,
  );

  const content = await requestStructuredJson(systemPrompt, userPrompt);
  const payload = parseJsonPayload<StructuredChatPayload>(content);

  return {
    reply: normalizeText(payload.reply, 4000) || "当前没有生成有效回答，请换个问法再试一次。",
    suggestions: normalizeList(payload.suggestions, 4, 60),
    contextDigest: snapshot.metrics,
  };
}

// 让 AI 生成可直接落到表单里的结构化草稿，减少用户自己拼装文案。
export async function generateDraftWithAi(input: DraftInput): Promise<AiDraftResponse> {
  const basePrompt = [
    "你是 Campus Hub 的中文内容策划助手。",
    "你要生成适合校园社区发布的文案，语气自然，信息完整，避免空话。",
    "你必须严格围绕用户提示生成，不能偏离主题，更不能替换成其他校园话题。",
    "如果用户已经提供当前草稿，优先在其基础上优化，而不是完全重写成无关内容。",
    "你必须返回 JSON，不要输出 Markdown。",
  ].join("\n");

  const content = await requestStructuredJson(
    basePrompt,
    JSON.stringify(
      {
        task:
          input.mode === "question"
            ? "为校园问答生成标题、正文、标签建议。"
            : input.mode === "activity"
              ? "为校园活动生成标题、正文、地点建议。"
              : "为校园搭子招募生成标题、正文、集合点、时间安排和联系说明。",
        mode: input.mode,
        current: input.current ?? null,
        userPrompt: input.prompt,
        mustFollow: [
          "严格保留用户主题",
          "避免生成和提示无关的默认校园模板",
          "信息要可直接落到表单字段中",
        ],
        rules:
          input.mode === "question"
            ? {
                titleMaxLength: 120,
                contentMaxLength: 5000,
                tagsMaxCount: 5,
                tagMaxLength: 16,
                outputJsonShape: {
                  title: "string",
                  content: "string",
                  tags: ["string"],
                  tips: ["string"],
                },
              }
            : input.mode === "activity"
              ? {
                  titleMaxLength: 120,
                  contentMaxLength: 5000,
                  locationMaxLength: 200,
                  outputJsonShape: {
                    title: "string",
                    content: "string",
                    location: "string",
                    tips: ["string"],
                  },
                }
              : {
                  titleMaxLength: 120,
                  contentMaxLength: 5000,
                  meetingPointMaxLength: 120,
                  scheduleTextMaxLength: 200,
                  contactNoteMaxLength: 200,
                  outputJsonShape: {
                    title: "string",
                    content: "string",
                    meetingPoint: "string",
                    scheduleText: "string",
                    contactNote: "string",
                    tips: ["string"],
                  },
                },
      },
      null,
      2,
    ),
  );

  if (input.mode === "question") {
    const payload = parseJsonPayload<StructuredQuestionDraft>(content);
    return {
      mode: "question",
      title: normalizeText(payload.title, 120),
      content: normalizeText(payload.content, 5000),
      tags: normalizeQuestionTags(payload.tags),
      tips: normalizeList(payload.tips, 4, 80),
    };
  }

  if (input.mode === "activity") {
    const payload = parseJsonPayload<StructuredActivityDraft>(content);
    return {
      mode: "activity",
      title: normalizeText(payload.title, 120),
      content: normalizeText(payload.content, 5000),
      location: normalizeText(payload.location, 200),
      tips: normalizeList(payload.tips, 4, 80),
    };
  }

  const payload = parseJsonPayload<StructuredPartnerDraft>(content);
  return {
    mode: "partner",
    title: normalizeText(payload.title, 120),
    content: normalizeText(payload.content, 5000),
    meetingPoint: normalizeText(payload.meetingPoint, 120),
    scheduleText: normalizeText(payload.scheduleText, 200),
    contactNote: normalizeText(payload.contactNote, 200),
    tips: normalizeList(payload.tips, 4, 80),
  };
}

// 生成首页社区摘要，方便答辩时快速说明系统当前运行状态。
export async function generateCommunityBrief(userId?: string): Promise<AiCommunityBriefResponse> {
  const snapshot = await getCommunitySnapshot(userId);
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文社区运营总览助手。",
      "你要基于站内数据生成一段适合首页展示的社区摘要。",
      "内容要像产品内运营提示，不要写成论文，也不要空话。",
      "必须返回 JSON：{\"headline\": string, \"summary\": string, \"highlights\": string[], \"actions\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据站内上下文，生成一段社区当前状态摘要、亮点和下一步动作建议。",
        snapshot,
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredCommunityBrief>(content);

  return {
    headline: normalizeText(payload.headline, 80) || "AI 社区摘要",
    summary: normalizeText(payload.summary, 800) || "当前暂无可用摘要。",
    highlights: normalizeList(payload.highlights, 4, 80),
    actions: normalizeList(payload.actions, 4, 80),
  };
}

// 生成管理台治理周报，帮助管理员更像在持续运营社区。
export async function generateAdminReport(): Promise<AiAdminReportResponse> {
  const snapshot = await getAdminGovernanceSnapshot();
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文治理分析助手。",
      "请基于后台治理数据，生成一份简洁的管理员周报。",
      "必须指出风险等级、当前治理重点和下一步建议。",
      "必须返回 JSON：{\"headline\": string, \"riskLevel\": \"LOW\" | \"MEDIUM\" | \"HIGH\", \"summary\": string, \"highlights\": string[], \"actions\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据管理台治理数据生成管理员周报。",
        snapshot,
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredAdminReport>(content);
  const riskLevel = payload.riskLevel === "HIGH" || payload.riskLevel === "MEDIUM" ? payload.riskLevel : "LOW";

  return {
    headline: normalizeText(payload.headline, 80) || "AI 治理周报",
    riskLevel,
    summary: normalizeText(payload.summary, 900) || "当前暂无可用治理摘要。",
    highlights: normalizeList(payload.highlights, 4, 90),
    actions: normalizeList(payload.actions, 4, 90),
  };
}

// 总结地点评价，帮助地图模块从“评价列表”提升到“可读结论”。
export async function generateMapPlaceSummary(placeId: string): Promise<AiMapPlaceSummaryResponse> {
  const snapshot = await getMapPlaceSummarySnapshot(placeId);

  if (snapshot.reviews.length === 0) {
    throw new AppError("当前地点暂无评价，无法生成 AI 摘要", "AI_SUMMARY_NOT_READY", 400);
  }

  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文地点点评助手。",
      "你要基于地点资料和用户评价，提炼出适合地图页展示的摘要。",
      "要区分优点、注意事项和适合人群。",
      "必须返回 JSON：{\"headline\": string, \"summary\": string, \"positives\": string[], \"cautions\": string[], \"fitFor\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据地点和评价内容生成简洁的地点点评摘要。",
        snapshot,
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredMapSummary>(content);

  return {
    headline: normalizeText(payload.headline, 80) || "AI 点评摘要",
    summary: normalizeText(payload.summary, 800) || "当前暂无可用点评摘要。",
    positives: normalizeList(payload.positives, 4, 80),
    cautions: normalizeList(payload.cautions, 4, 80),
    fitFor: normalizeList(payload.fitFor, 4, 80),
  };
}

// 归纳问题和现有回答，生成适合详情页展示的洞察摘要。
export async function generateQuestionSummary(questionId: string): Promise<AiQuestionSummaryResponse> {
  const snapshot = await getQuestionInsightSnapshot(questionId);
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文问答分析助手。",
      "你需要根据提问和已有回答，提炼问题现状、共识点、仍待补充的信息和建议动作。",
      "如果当前还没有回答，也要明确说明，并给出合适的补充方向。",
      "必须返回 JSON：{\"headline\": string, \"summary\": string, \"consensus\": string[], \"pendingPoints\": string[], \"suggestedActions\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据问题和回答生成详情页洞察摘要。",
        snapshot,
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredQuestionSummary>(content);

  return {
    headline: normalizeText(payload.headline, 80) || "AI 问题洞察",
    summary: normalizeText(payload.summary, 900) || "当前暂无可用问题摘要。",
    consensus: normalizeList(payload.consensus, 4, 90),
    pendingPoints: normalizeList(payload.pendingPoints, 4, 90),
    suggestedActions: normalizeList(payload.suggestedActions, 4, 90),
  };
}

// 基于问题上下文生成回答草稿，帮助用户更快写出结构化回复。
export async function generateAnswerDraft(
  questionId: string,
  prompt: string,
  current?: string,
): Promise<AiAnswerDraftResponse> {
  const snapshot = await getQuestionInsightSnapshot(questionId);
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文问答回答助手。",
      "请根据问题上下文和用户要求，生成一条可直接发布的回答草稿。",
      "回答必须紧扣问题，不要偏题，也不要虚构学校制度和不存在的具体信息。",
      "如果没有把握，要用建议语气，不要伪装成确定事实。",
      "必须返回 JSON：{\"content\": string, \"highlights\": string[], \"tips\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据问题详情和用户意图生成回答草稿。",
        snapshot,
        prompt,
        current: current ?? "",
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredAnswerDraft>(content);

  return {
    content: normalizeText(payload.content, 5000) || "当前没有生成有效回答，请换个角度再试一次。",
    highlights: normalizeList(payload.highlights, 4, 90),
    tips: normalizeList(payload.tips, 4, 90),
  };
}

// 将分散通知压缩成行动视角的速览，提升通知中心的信息效率。
export async function generateNotificationDigest(userId: string): Promise<AiNotificationDigestResponse> {
  const snapshot = await getNotificationDigestSnapshot(userId);
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文通知整理助手。",
      "你要根据当前用户的通知列表，提炼出最值得优先处理的事项。",
      "摘要要强调行动优先级，避免泛泛总结。",
      "必须返回 JSON：{\"headline\": string, \"summary\": string, \"priorities\": string[], \"actions\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据通知列表生成通知速览。",
        snapshot,
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredNotificationDigest>(content);

  return {
    headline: normalizeText(payload.headline, 80) || "AI 通知速览",
    summary: normalizeText(payload.summary, 900) || "当前暂无可用通知摘要。",
    priorities: normalizeList(payload.priorities, 4, 90),
    actions: normalizeList(payload.actions, 4, 90),
  };
}

// 根据个人工作台数据生成简报，让用户一进工作台就知道优先处理什么。
export async function generateWorkspaceBrief(userId: string): Promise<AiWorkspaceBriefResponse> {
  const snapshot = await getWorkspaceBriefSnapshot(userId);
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文个人效率助手。",
      "你要根据用户工作台数据，生成一份高信息密度的个人简报。",
      "请明确当前焦点、优先处理项和可执行动作，不要写空泛鼓励语。",
      "必须返回 JSON：{\"headline\": string, \"summary\": string, \"priorities\": string[], \"actions\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据个人工作台数据生成个人简报。",
        snapshot,
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredWorkspaceBrief>(content);

  return {
    headline: normalizeText(payload.headline, 80) || "AI 工作台简报",
    summary: normalizeText(payload.summary, 900) || "当前暂无可用工作台摘要。",
    priorities: normalizeList(payload.priorities, 4, 90),
    actions: normalizeList(payload.actions, 4, 90),
  };
}

// 根据搭子需求上下文生成申请备注草稿，提升申请文案质量。
export async function generatePartnerApplicationDraft(
  postId: string,
  prompt: string,
  current?: string,
): Promise<AiPartnerApplicationDraftResponse> {
  const snapshot = await getPartnerApplicationSnapshot(postId);
  const content = await requestStructuredJson(
    [
      "你是 Campus Hub 的中文搭子申请助手。",
      "请根据搭子需求内容和用户提示，生成一段真诚、简洁、具体的申请备注。",
      "申请备注应该突出时间匹配、目标一致性和配合方式，避免空泛吹捧。",
      "必须返回 JSON：{\"message\": string, \"highlights\": string[], \"tips\": string[] }。",
    ].join("\n"),
    JSON.stringify(
      {
        task: "根据搭子需求和用户要求生成申请备注。",
        snapshot,
        prompt,
        current: current ?? "",
      },
      null,
      2,
    ),
  );

  const payload = parseJsonPayload<StructuredPartnerApplicationDraft>(content);

  return {
    message: normalizeText(payload.message, 1000) || "你好，我对这个搭子需求很感兴趣，希望进一步了解安排。",
    highlights: normalizeList(payload.highlights, 4, 90),
    tips: normalizeList(payload.tips, 4, 90),
  };
}
