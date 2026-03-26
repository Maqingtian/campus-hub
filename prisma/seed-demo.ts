import {
  ApplicationStatus,
  MapPlaceLocationType,
  PartnerPostStatus,
  PrismaClient,
  RegistrationStatus,
  ReviewType,
  Role,
} from "@prisma/client";
import { normalizeQuestionTags, slugifyQuestionTag } from "../src/lib/question-tags";

const prisma = new PrismaClient();
const baseNow = new Date("2026-03-09T12:00:00.000Z");

type DemoUser = {
  id: string;
  email: string;
  name: string;
};

function daysAgo(days: number, hour = 20, minute = 0) {
  return new Date(baseNow.getTime() - days * 24 * 60 * 60 * 1000 + hour * 60 * 60 * 1000 + minute * 60 * 1000);
}

function daysFromNow(days: number, hour = 19, minute = 0) {
  return new Date(baseNow.getTime() + days * 24 * 60 * 60 * 1000 + hour * 60 * 60 * 1000 + minute * 60 * 1000);
}

function hoursAfter(value: Date, hours: number) {
  return new Date(value.getTime() + hours * 60 * 60 * 1000);
}

function envOrFallback(value: string | undefined, fallback: string) {
  const normalized = (value ?? "").trim();
  return normalized.length > 0 ? normalized : fallback;
}

async function syncTimestamps(table: string, id: string, createdAt: Date, updatedAt?: Date) {
  if (updatedAt) {
    await prisma.$executeRawUnsafe(
      `UPDATE "${table}" SET "createdAt" = $1, "updatedAt" = $2 WHERE "id" = $3`,
      createdAt,
      updatedAt,
      id,
    );
    return;
  }

  await prisma.$executeRawUnsafe(
    `UPDATE "${table}" SET "createdAt" = $1 WHERE "id" = $2`,
    createdAt,
    id,
  );
}

async function clearSeededArtifacts() {
  await prisma.$executeRawUnsafe(
    `DELETE FROM "Notification" WHERE COALESCE("payload"->>'seedSource', '') = 'demo'`,
  );
  await prisma.$executeRawUnsafe(
    `DELETE FROM "AdminAuditLog" WHERE COALESCE("detail"->>'seedSource', '') = 'demo'`,
  );
}

async function createSeedNotification(payload: {
  userId: string;
  actorId?: string | null;
  type: string;
  title: string;
  content?: string;
  link?: string;
  isRead?: boolean;
  createdAt: Date;
  readAt?: Date;
}) {
  const created = await prisma.notification.create({
    data: {
      userId: payload.userId,
      actorId: payload.actorId ?? null,
      type: payload.type,
      title: payload.title,
      content: payload.content ?? null,
      link: payload.link ?? null,
      isRead: payload.isRead ?? false,
      readAt: payload.isRead ? payload.readAt ?? payload.createdAt : null,
      payload: {
        seedSource: "demo",
      },
    },
    select: { id: true },
  });

  await syncTimestamps("Notification", created.id, payload.createdAt);
}

async function createSeedAuditLog(payload: {
  action: string;
  targetType: string;
  targetId: string;
  actorId: string;
  createdAt: Date;
  detail?: Record<string, unknown>;
}) {
  const created = await prisma.adminAuditLog.create({
    data: {
      action: payload.action,
      targetType: payload.targetType,
      targetId: payload.targetId,
      actorId: payload.actorId,
      detail: {
        seedSource: "demo",
        ...(payload.detail ?? {}),
      },
    },
    select: { id: true },
  });

  await syncTimestamps("AdminAuditLog", created.id, payload.createdAt);
}

// 确保演示账号存在，便于构造跨模块关联数据。
async function ensureDemoUsers() {
  const users = [
    {
      key: "admin",
      email: envOrFallback(process.env.TEST_ADMIN_EMAIL, "admin@local.test"),
      name: envOrFallback(process.env.TEST_ADMIN_NAME, "Test Admin"),
      role: Role.ADMIN,
      emailVerifiedAt: hoursAfter(daysAgo(180, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(180, 9),
    },
    {
      key: "student1",
      email: envOrFallback(process.env.TEST_USER_1_EMAIL, "student1@local.test"),
      name: envOrFallback(process.env.TEST_USER_1_NAME, "Test Student One"),
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(120, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(120, 9),
    },
    {
      key: "student2",
      email: envOrFallback(process.env.TEST_USER_2_EMAIL, "student2@local.test"),
      name: envOrFallback(process.env.TEST_USER_2_NAME, "Test Student Two"),
      role: Role.USER,
      emailVerifiedAt: null,
      emailNotificationsEnabled: true,
      createdAt: daysAgo(110, 9),
    },
    {
      key: "owner",
      email: "qa-demo-owner@local",
      name: "校园助手甲",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(150, 10), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(150, 10),
    },
    {
      key: "helper",
      email: "qa-demo-helper@local",
      name: "校园助手乙",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(146, 10), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(146, 10),
    },
    {
      key: "peer",
      email: "qa-demo-peer@local",
      name: "校园助手丙",
      role: Role.USER,
      emailVerifiedAt: null,
      emailNotificationsEnabled: true,
      createdAt: daysAgo(144, 10),
    },
    {
      key: "classRep",
      email: "class-rep@local",
      name: "学委小周",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(132, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(132, 9),
    },
    {
      key: "photographer",
      email: "photo-club@local",
      name: "摄影社阿宁",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(128, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(128, 9),
    },
    {
      key: "runner",
      email: "runner@local",
      name: "跑步社小赵",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(126, 9), 12),
      emailNotificationsEnabled: false,
      createdAt: daysAgo(126, 9),
    },
    {
      key: "foodie",
      email: "foodie@local",
      name: "食堂观察员小陈",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(124, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(124, 9),
    },
    {
      key: "librarian",
      email: "library-volunteer@local",
      name: "图书馆志愿者阿雅",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(122, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(122, 9),
    },
    {
      key: "gamer",
      email: "esports@local",
      name: "电竞社小谢",
      role: Role.USER,
      emailVerifiedAt: null,
      emailNotificationsEnabled: true,
      createdAt: daysAgo(118, 9),
    },
    {
      key: "graduate",
      email: "graduate-mentor@local",
      name: "毕设学长老胡",
      role: Role.USER,
      emailVerifiedAt: hoursAfter(daysAgo(116, 9), 12),
      emailNotificationsEnabled: true,
      createdAt: daysAgo(116, 9),
    },
    {
      key: "mapDemo",
      email: "demo-map-seed@local",
      name: "地图示例账号",
      role: Role.USER,
      emailVerifiedAt: null,
      emailNotificationsEnabled: true,
      createdAt: daysAgo(112, 9),
    },
  ];

  const result = new Map<string, DemoUser>();

  for (const item of users) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: {
        name: item.name,
        role: item.role,
        emailVerifiedAt: item.emailVerifiedAt,
        emailNotificationsEnabled: item.emailNotificationsEnabled,
      },
      create: {
        email: item.email,
        name: item.name,
        role: item.role,
        emailVerifiedAt: item.emailVerifiedAt,
        emailNotificationsEnabled: item.emailNotificationsEnabled,
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    await syncTimestamps("User", user.id, item.createdAt, item.createdAt);

    result.set(item.key, {
      id: user.id,
      email: user.email ?? item.email,
      name: user.name ?? item.name,
    });
  }

  return {
    admin: result.get("admin")!,
    student1: result.get("student1")!,
    student2: result.get("student2")!,
    owner: result.get("owner")!,
    helper: result.get("helper")!,
    peer: result.get("peer")!,
    classRep: result.get("classRep")!,
    photographer: result.get("photographer")!,
    runner: result.get("runner")!,
    foodie: result.get("foodie")!,
    librarian: result.get("librarian")!,
    gamer: result.get("gamer")!,
    graduate: result.get("graduate")!,
    mapDemo: result.get("mapDemo")!,
  };
}

// 按标题和作者确保问题存在，避免重复插入。
async function ensureQuestion(title: string, content: string, authorId: string) {
  const existing = await prisma.question.findFirst({
    where: {
      title,
      authorId,
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.question.update({
      where: { id: existing.id },
      data: {
        content,
        deletedAt: null,
        deletedById: null,
      },
    });
    return existing.id;
  }

  const created = await prisma.question.create({
    data: { title, content, authorId },
    select: { id: true },
  });

  return created.id;
}

// 为问题同步标签，便于演示论坛式分类与筛选。
async function setQuestionTags(questionId: string, tagNames: string[]) {
  const normalizedTags = normalizeQuestionTags(tagNames);

  await prisma.$transaction(async (tx) => {
    await tx.questionTag.deleteMany({
      where: { questionId },
    });

    if (normalizedTags.length === 0) {
      return;
    }

    for (const item of normalizedTags) {
      await tx.tag.upsert({
        where: { slug: slugifyQuestionTag(item.name) },
        update: { name: item.name },
        create: {
          name: item.name,
          slug: item.slug,
        },
      });
    }

    const tags = await tx.tag.findMany({
      where: {
        slug: {
          in: normalizedTags.map((item) => item.slug),
        },
      },
      select: {
        id: true,
        slug: true,
      },
    });

    const orderedTagIds = normalizedTags
      .map((item) => tags.find((tag) => tag.slug === item.slug)?.id ?? null)
      .filter((value): value is string => Boolean(value));

    if (orderedTagIds.length > 0) {
      await tx.questionTag.createMany({
        data: orderedTagIds.map((tagId) => ({
          questionId,
          tagId,
        })),
        skipDuplicates: true,
      });
    }
  });
}

// 按问题、作者、内容去重写入回答。
async function ensureAnswer(questionId: string, authorId: string, content: string) {
  const existing = await prisma.answer.findFirst({
    where: {
      questionId,
      authorId,
      content,
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.answer.update({
      where: { id: existing.id },
      data: {
        deletedAt: null,
        deletedById: null,
      },
    });
    return existing.id;
  }

  const created = await prisma.answer.create({
    data: { questionId, authorId, content },
    select: { id: true },
  });

  return created.id;
}

// 按标题和组织者确保活动存在。
async function ensureActivity(payload: {
  title: string;
  content: string;
  location: string;
  startAt: Date;
  endAt: Date;
  capacity?: number;
  organizerId: string;
}) {
  const existing = await prisma.activity.findFirst({
    where: {
      title: payload.title,
      organizerId: payload.organizerId,
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.activity.update({
      where: { id: existing.id },
      data: {
        content: payload.content,
        location: payload.location,
        startAt: payload.startAt,
        endAt: payload.endAt,
        capacity: payload.capacity ?? null,
      },
    });
    return existing.id;
  }

  const created = await prisma.activity.create({
    data: payload,
    select: { id: true },
  });

  return created.id;
}

// 统一设置活动报名状态，便于构造已报名与已取消场景。
async function upsertRegistration(activityId: string, userId: string, status: RegistrationStatus) {
  await prisma.activityRegistration.upsert({
    where: {
      activityId_userId: {
        activityId,
        userId,
      },
    },
    update: { status },
    create: { activityId, userId, status },
  });
}

// 按标题和发布者确保搭子需求存在。
async function ensurePartnerPost(payload: {
  title: string;
  content: string;
  ownerId: string;
  typeCode: string;
  meetingPoint?: string;
  scheduleText?: string;
  contactNote?: string;
  maxMembers?: number;
  status?: PartnerPostStatus;
}) {
  const type = await prisma.partnerType.findUnique({
    where: { code: payload.typeCode },
    select: { id: true },
  });

  if (!type) {
    throw new Error(`缺少搭子类型：${payload.typeCode}，请先执行 prisma:seed`);
  }

  const existing = await prisma.partnerPost.findFirst({
    where: {
      title: payload.title,
      ownerId: payload.ownerId,
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.partnerPost.update({
      where: { id: existing.id },
      data: {
        content: payload.content,
        meetingPoint: payload.meetingPoint,
        scheduleText: payload.scheduleText,
        contactNote: payload.contactNote,
        maxMembers: payload.maxMembers,
        status: payload.status ?? PartnerPostStatus.OPEN,
      },
    });
    return existing.id;
  }

  const created = await prisma.partnerPost.create({
    data: {
      title: payload.title,
      content: payload.content,
      ownerId: payload.ownerId,
      typeId: type.id,
      meetingPoint: payload.meetingPoint,
      scheduleText: payload.scheduleText,
      contactNote: payload.contactNote,
      maxMembers: payload.maxMembers,
      status: payload.status ?? PartnerPostStatus.OPEN,
    },
    select: { id: true },
  });

  return created.id;
}

// 统一写入搭子申请状态。
async function upsertPartnerApplication(payload: {
  postId: string;
  applicantId: string;
  message?: string;
  status: ApplicationStatus;
  reviewedById?: string;
}) {
  await prisma.partnerApplication.upsert({
    where: {
      postId_applicantId: {
        postId: payload.postId,
        applicantId: payload.applicantId,
      },
    },
    update: {
      message: payload.message,
      status: payload.status,
      reviewedAt:
        payload.status === ApplicationStatus.PENDING || payload.status === ApplicationStatus.WAITLIST
          ? null
          : new Date(),
      reviewedById:
        payload.status === ApplicationStatus.PENDING || payload.status === ApplicationStatus.WAITLIST
          ? null
          : payload.reviewedById ?? null,
    },
    create: {
      postId: payload.postId,
      applicantId: payload.applicantId,
      message: payload.message,
      status: payload.status,
      reviewedAt:
        payload.status === ApplicationStatus.PENDING || payload.status === ApplicationStatus.WAITLIST
          ? null
          : new Date(),
      reviewedById:
        payload.status === ApplicationStatus.PENDING || payload.status === ApplicationStatus.WAITLIST
          ? null
          : payload.reviewedById ?? null,
    },
  });
}

// 按标题和创建者确保地图地点存在，支持地图点位与食堂窗口两种定位。
async function ensureMapPlace(payload: {
  categoryCode: string;
  locationType: MapPlaceLocationType;
  title: string;
  description?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  canteenName?: string;
  canteenFloor?: string;
  canteenWindow?: string;
  creatorId: string;
}) {
  const category = await prisma.mapCategory.findUnique({
    where: { code: payload.categoryCode },
    select: { id: true },
  });

  if (!category) {
    throw new Error(`缺少地图分类：${payload.categoryCode}，请先执行 prisma:seed`);
  }

  const existing = await prisma.mapPlace.findFirst({
    where: {
      title: payload.title,
      creatorId: payload.creatorId,
    },
    select: { id: true },
  });

  const data = {
    categoryId: category.id,
    locationType: payload.locationType,
    title: payload.title,
    description: payload.description ?? null,
    address: payload.address ?? null,
    latitude: payload.locationType === MapPlaceLocationType.MAP_POINT ? payload.latitude ?? null : null,
    longitude: payload.locationType === MapPlaceLocationType.MAP_POINT ? payload.longitude ?? null : null,
    canteenName:
      payload.locationType === MapPlaceLocationType.CANTEEN_WINDOW ? payload.canteenName ?? null : null,
    canteenFloor:
      payload.locationType === MapPlaceLocationType.CANTEEN_WINDOW ? payload.canteenFloor ?? null : null,
    canteenWindow:
      payload.locationType === MapPlaceLocationType.CANTEEN_WINDOW ? payload.canteenWindow ?? null : null,
    creatorId: payload.creatorId,
  };

  if (existing) {
    await prisma.mapPlace.update({
      where: { id: existing.id },
      data,
    });
    return existing.id;
  }

  const created = await prisma.mapPlace.create({
    data,
    select: { id: true },
  });

  return created.id;
}

// 同一用户对同一地点只保留一条评价，重复写入时执行更新。
async function upsertMapReview(payload: {
  placeId: string;
  userId: string;
  type: ReviewType;
  rating: number;
  content: string;
}) {
  await prisma.mapReview.upsert({
    where: {
      placeId_userId: {
        placeId: payload.placeId,
        userId: payload.userId,
      },
    },
    update: {
      type: payload.type,
      rating: payload.rating,
      content: payload.content,
    },
    create: payload,
  });
}

async function main() {
  const users = await ensureDemoUsers();

  const question1Id = await ensureQuestion(
    "校内自习室晚上几点关闭？",
    "最近准备复习算法，想确认教学楼和图书馆自习区的关闭时间，避免白跑。",
    users.owner.id,
  );
  const question2Id = await ensureQuestion(
    "数据结构期末复习怎么安排更高效？",
    "目前只做完线性表和树，图和排序还没系统过。有没有适合一周冲刺的计划？",
    users.helper.id,
  );
  const question3Id = await ensureQuestion(
    "图书馆打印价格是多少？",
    "准备打印课程资料，想知道单双面和彩色的大致价格区间。",
    users.peer.id,
  );

  await setQuestionTags(question1Id, ["自习室", "校园生活"]);
  await setQuestionTags(question2Id, ["课程学习", "考试复习"]);
  await setQuestionTags(question3Id, ["打印复印", "校园生活"]);

  await ensureAnswer(
    question1Id,
    users.helper.id,
    "图书馆一楼自习区通常 22:30 关闭，考试周可能延长，建议关注馆内公告。",
  );
  await ensureAnswer(
    question1Id,
    users.peer.id,
    "教学楼自习教室多数在 22:00 左右清场，可以提前问一下保安当日安排。",
  );
  await ensureAnswer(
    question2Id,
    users.owner.id,
    "建议按“树 -> 图 -> 排序”拆成三天，后四天刷题和复盘错题，效果会更稳定。",
  );

  const now = Date.now();
  const activity1Id = await ensureActivity({
    title: "周三晚算法刷题自习",
    content: "面向期中考试的算法题集中训练，现场会按难度分层讲解题思路。",
    location: "图书馆 302 研讨室",
    startAt: new Date(now + 2 * 24 * 60 * 60 * 1000),
    endAt: new Date(now + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
    capacity: 20,
    organizerId: users.owner.id,
  });
  const activity2Id = await ensureActivity({
    title: "校园晨跑打卡",
    content: "每周五早上 6:40 南门集合，轻松跑 3km，适合新手。",
    location: "操场南门",
    startAt: new Date(now + 4 * 24 * 60 * 60 * 1000),
    endAt: new Date(now + 4 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
    capacity: 30,
    organizerId: users.helper.id,
  });
  await ensureActivity({
    title: "课程设计经验分享（往期）",
    content: "已结束场次，用于演示“已结束”活动状态。",
    location: "教学楼 A201",
    startAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    endAt: new Date(now - 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
    capacity: 50,
    organizerId: users.peer.id,
  });

  await upsertRegistration(activity1Id, users.helper.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity1Id, users.peer.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity2Id, users.owner.id, RegistrationStatus.CANCELED);

  const post1Id = await ensurePartnerPost({
    title: "高数冲刺学习搭子",
    content: "希望找 1-2 位同学一起晚自习，主攻极限和积分专题。",
    ownerId: users.owner.id,
    typeCode: "study",
    meetingPoint: "图书馆三楼东侧自习区",
    scheduleText: "每周二、周四 19:00-21:30",
    contactNote: "先站内信确认，再拉学习小群",
    maxMembers: 1,
    status: PartnerPostStatus.OPEN,
  });
  const post2Id = await ensurePartnerPost({
    title: "晚饭后羽毛球搭子",
    content: "工作日 19:30-20:30 打球，偏休闲强度，欢迎新手。",
    ownerId: users.helper.id,
    typeCode: "sports",
    meetingPoint: "体育馆羽毛球场 2 号场",
    scheduleText: "工作日 19:30-20:30",
    contactNote: "自带球拍即可，接受新手",
    maxMembers: 4,
    status: PartnerPostStatus.OPEN,
  });
  await ensurePartnerPost({
    title: "周末美食探店搭子（示例）",
    content: "周末想一起试试校内外平价餐厅，适合拍照记录和顺路探店。",
    ownerId: users.peer.id,
    typeCode: "food",
    meetingPoint: "一食堂门口集合",
    scheduleText: "周六 18:00 后",
    contactNote: "以站内信为准，确认后再建群",
    maxMembers: 1,
    status: PartnerPostStatus.OPEN,
  });

  await upsertPartnerApplication({
    postId: post1Id,
    applicantId: users.helper.id,
    message: "我主要想补微分方程，晚自习时间可以配合。",
    status: ApplicationStatus.ACCEPTED,
    reviewedById: users.owner.id,
  });
  await upsertPartnerApplication({
    postId: post1Id,
    applicantId: users.peer.id,
    message: "我周二周四有空，希望一起刷历年题。",
    status: ApplicationStatus.WAITLIST,
  });
  await upsertPartnerApplication({
    postId: post2Id,
    applicantId: users.owner.id,
    message: "球拍可自备，主要想规律运动。",
    status: ApplicationStatus.REJECTED,
    reviewedById: users.helper.id,
  });
  await upsertPartnerApplication({
    postId: post2Id,
    applicantId: users.peer.id,
    message: "之前申请过，后来时间冲突先撤回。",
    status: ApplicationStatus.WITHDRAWN,
  });

  const noodlesPlaceId = await ensureMapPlace({
    categoryCode: "food",
    locationType: MapPlaceLocationType.CANTEEN_WINDOW,
    title: "一食堂二楼 8 号窗口·招牌牛肉面",
    description: "面条现煮，汤头稳定，晚高峰排队时间约 8-12 分钟。",
    address: "安徽信息工程学院 一食堂",
    canteenName: "一食堂",
    canteenFloor: "二楼",
    canteenWindow: "8号窗口",
    creatorId: users.owner.id,
  });
  const studyRoomPlaceId = await ensureMapPlace({
    categoryCode: "study_room",
    locationType: MapPlaceLocationType.MAP_POINT,
    title: "图书馆三楼安静自习区",
    description: "适合晚间复习，插座较多，建议 19:00 前入座。",
    address: "安徽信息工程学院 图书馆三楼",
    latitude: 31.134563,
    longitude: 118.406878,
    creatorId: users.helper.id,
  });
  const avoidPlaceId = await ensureMapPlace({
    categoryCode: "avoid",
    locationType: MapPlaceLocationType.MAP_POINT,
    title: "北门跑道积水点",
    description: "雨后路面积水明显，夜跑需绕行。",
    address: "安徽信息工程学院 北门跑道拐角",
    latitude: 31.135114,
    longitude: 118.405221,
    creatorId: users.peer.id,
  });

  await upsertMapReview({
    placeId: noodlesPlaceId,
    userId: users.helper.id,
    type: ReviewType.RECOMMEND,
    rating: 5,
    content: "面条筋道，牛肉分量稳定，属于校内面食优先推荐窗口。",
  });
  await upsertMapReview({
    placeId: noodlesPlaceId,
    userId: users.peer.id,
    type: ReviewType.WARN,
    rating: 3,
    content: "晚高峰排队较长，赶时间不建议 18:00-18:30 前往。",
  });
  await upsertMapReview({
    placeId: studyRoomPlaceId,
    userId: users.owner.id,
    type: ReviewType.RECOMMEND,
    rating: 4,
    content: "整体安静，网络稳定，适合双人结对复习。",
  });
  await upsertMapReview({
    placeId: avoidPlaceId,
    userId: users.helper.id,
    type: ReviewType.WARN,
    rating: 2,
    content: "雨后积水和路灯盲区叠加，建议夜间绕行。",
  });

  // 追加更丰富的社区数据，让演示环境更接近真实已运营社区。
  const extraQuestions = [
    {
      title: "二食堂晚上还有没有低脂餐？",
      content: "最近在控制饮食，想找晚饭不太油的窗口，最好下课后还能吃到。",
      authorId: users.foodie.id,
      tags: ["食堂推荐", "校园生活"],
      answers: [
        { authorId: users.peer.id, content: "二食堂晚上 18:30 前后还有轻食窗口，鸡胸和蔬菜饭卖得比较快。" },
        { authorId: users.foodie.id, content: "如果下课比较晚，可以先看地图页里的食堂窗口点评，那边有更新后的排队情况。" },
      ],
      createdAt: daysAgo(21, 18),
      updatedAt: daysAgo(20, 19),
    },
    {
      title: "Python 大作业组队还缺一人吗？",
      content: "会做后端接口和简单可视化，希望找还没满人的队伍一起完成课程大作业。",
      authorId: users.student1.id,
      tags: ["课程学习", "校园生活"],
      answers: [
        { authorId: users.graduate.id, content: "可以先在班群里发你擅长的技术栈，再把已有作品贴出来，组队效率会高很多。" },
        { authorId: users.helper.id, content: "如果你能负责接口和部署，通常会很受欢迎，尽量把你能承担的工作写具体。" },
      ],
      createdAt: daysAgo(19, 20),
      updatedAt: daysAgo(18, 21),
    },
    {
      title: "校园网晚高峰掉线怎么排查？",
      content: "宿舍里最近晚上 20 点以后经常掉线，不确定是路由器还是校园网认证问题。",
      authorId: users.librarian.id,
      tags: ["宿舍问题", "校园生活"],
      answers: [
        { authorId: users.owner.id, content: "先确认是否多个设备同时掉线，如果只有路由器掉线，多半是认证续期或散热问题。" },
      ],
      createdAt: daysAgo(17, 20),
      updatedAt: daysAgo(16, 20),
    },
    {
      title: "期末周空教室哪里最稳定？",
      content: "图书馆太满了，想找几个晚上还开门、插座也够用的教室。",
      authorId: users.classRep.id,
      tags: ["自习室", "考试复习"],
      answers: [
        { authorId: users.student1.id, content: "教学楼 B 区 4 楼靠东侧的教室晚上人相对少，插座也够用，就是要早点去。" },
        { authorId: users.librarian.id, content: "如果只是两三个人结对复习，图书馆研讨室预约成功率比空教室高。" },
      ],
      createdAt: daysAgo(13, 18),
      updatedAt: daysAgo(12, 18),
    },
    {
      title: "毕设开题答辩 PPT 建议准备几页？",
      content: "内容包括背景、方案、计划和风险控制，担心讲太快也担心超时。",
      authorId: users.student2.id,
      tags: ["实习就业", "课程学习"],
      answers: [
        { authorId: users.graduate.id, content: "10 到 14 页比较稳，背景、问题、方案、进度、风险和计划都能覆盖，不容易超时。" },
        { authorId: users.admin.id, content: "如果老师更关注工程实现，可以把“系统架构”和“验收结果”单独拆一页。" },
      ],
      createdAt: daysAgo(11, 19),
      updatedAt: daysAgo(10, 18),
    },
    {
      title: "周末校内拍照机位推荐？",
      content: "想给社团拍一组春日宣传照，想找下午光线稳定、背景干净的位置。",
      authorId: users.photographer.id,
      tags: ["社团活动", "校园生活"],
      answers: [
        { authorId: users.mapDemo.id, content: "图书馆西侧草坪下午逆光很好看，操场看台边缘适合拍集体照。" },
      ],
      createdAt: daysAgo(8, 19),
      updatedAt: daysAgo(7, 19),
    },
    {
      title: "游戏建模比赛有人一起冲吗？",
      content: "这周刚看到院里转发的比赛通知，想找会 Unity 或建模的同学一起报名。",
      authorId: users.gamer.id,
      tags: ["社团活动", "课程学习"],
      answers: [
        { authorId: users.student1.id, content: "如果你这边负责玩法原型，我可以补 UI 和数据配置，周末可以先碰一次。" },
      ],
      createdAt: daysAgo(4, 19),
      updatedAt: daysAgo(3, 20),
    },
    {
      title: "春招简历想找人互相挑错，有推荐的流程吗？",
      content: "目前一页版基本写完了，想找同学或学长一起做 15 分钟快速点评。",
      authorId: users.student1.id,
      tags: ["实习就业", "校园生活"],
      answers: [
        { authorId: users.graduate.id, content: "建议先做三轮：自查关键词、同学互评、学长学姐终审，每轮只改最影响投递的一处。" },
        { authorId: users.classRep.id, content: "如果愿意，我可以把明晚活动页里的“简历门诊”顺手拉上你一起演示。" },
      ],
      createdAt: daysAgo(3, 18),
      updatedAt: daysAgo(1, 20),
    },
  ];

  for (const item of extraQuestions) {
    const questionId = await ensureQuestion(item.title, item.content, item.authorId);
    await setQuestionTags(questionId, item.tags);
    await syncTimestamps("Question", questionId, item.createdAt, item.updatedAt);

    for (const answer of item.answers) {
      const answerId = await ensureAnswer(questionId, answer.authorId, answer.content);
      await syncTimestamps("Answer", answerId, item.updatedAt, item.updatedAt);
    }
  }

  const deletedQuestionId = await ensureQuestion(
    "校门口代取快递收费合理吗？",
    "最近看到有人按件收费帮忙代取，不确定是否安全也不确定价格是否合理。",
    users.student2.id,
  );
  await setQuestionTags(deletedQuestionId, ["校园生活", "宿舍问题"]);
  await prisma.question.update({
    where: { id: deletedQuestionId },
    data: {
      deletedAt: daysAgo(4, 18),
      deletedById: users.admin.id,
    },
  });
  await syncTimestamps("Question", deletedQuestionId, daysAgo(6, 20), daysAgo(4, 18));

  const deletedAnswerId = await ensureAnswer(
    question1Id,
    users.student2.id,
    "直接换浏览器就好了，别问了。",
  );
  await prisma.answer.update({
    where: { id: deletedAnswerId },
    data: {
      deletedAt: daysAgo(15, 8),
      deletedById: users.admin.id,
    },
  });
  await syncTimestamps("Answer", deletedAnswerId, daysAgo(16, 9), daysAgo(15, 8));

  const activity3Id = await ensureActivity({
    title: "春招简历门诊",
    content: "现场做一页简历快速体检，重点看项目表达和岗位匹配。",
    location: "教学楼 B203",
    startAt: daysFromNow(1, 18),
    endAt: hoursAfter(daysFromNow(1, 18), 2),
    capacity: 18,
    organizerId: users.classRep.id,
  });
  const activity4Id = await ensureActivity({
    title: "AI 创客夜谈",
    content: "围绕课程项目、提示词工程和作品展示做经验交流。",
    location: "双创中心 101",
    startAt: daysFromNow(6, 19),
    endAt: hoursAfter(daysFromNow(6, 19), 2),
    capacity: 40,
    organizerId: users.graduate.id,
  });
  const activity5Id = await ensureActivity({
    title: "摄影社春景采风",
    content: "围绕图书馆、操场和宿舍区外景做一次轻量拍摄练习。",
    location: "图书馆门口集合",
    startAt: daysFromNow(8, 15),
    endAt: hoursAfter(daysFromNow(8, 15), 3),
    capacity: 16,
    organizerId: users.photographer.id,
  });
  const hiddenActivityId = await ensureActivity({
    title: "校园二手市集筹备会",
    content: "原计划在线下摊位区进行，但因场地审批未完成暂时隐藏。",
    location: "生活区连廊",
    startAt: daysFromNow(3, 16),
    endAt: hoursAfter(daysFromNow(3, 16), 2),
    capacity: 30,
    organizerId: users.foodie.id,
  });
  await prisma.activity.update({
    where: { id: hiddenActivityId },
    data: {
      isHidden: true,
      hiddenAt: daysAgo(1, 11),
      hiddenById: users.admin.id,
    },
  });

  await syncTimestamps("Activity", activity1Id, daysAgo(12, 18), daysAgo(1, 20));
  await syncTimestamps("Activity", activity2Id, daysAgo(15, 17), daysAgo(2, 8));
  await syncTimestamps("Activity", activity3Id, daysAgo(7, 17), daysAgo(1, 10));
  await syncTimestamps("Activity", activity4Id, daysAgo(10, 16), daysAgo(3, 16));
  await syncTimestamps("Activity", activity5Id, daysAgo(9, 18), daysAgo(2, 19));
  await syncTimestamps("Activity", hiddenActivityId, daysAgo(6, 14), daysAgo(1, 11));

  await upsertRegistration(activity3Id, users.student1.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity3Id, users.student2.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity3Id, users.owner.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity4Id, users.helper.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity4Id, users.photographer.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity5Id, users.foodie.id, RegistrationStatus.REGISTERED);
  await upsertRegistration(activity5Id, users.peer.id, RegistrationStatus.REGISTERED);

  const post3Id = await ensurePartnerPost({
    title: "英语口语晨读搭子",
    content: "早晨半小时晨读打卡，目标是提升开口流畅度和面试表达。",
    ownerId: users.classRep.id,
    typeCode: "study",
    meetingPoint: "图书馆一楼大厅",
    scheduleText: "工作日 07:10-07:40",
    contactNote: "迟到超过 10 分钟默认当天请假",
    maxMembers: 3,
    status: PartnerPostStatus.OPEN,
  });
  const post4Id = await ensurePartnerPost({
    title: "周末开黑上分搭子",
    content: "主打轻竞技和固定时间上分，要求沟通友好，能接受复盘。",
    ownerId: users.gamer.id,
    typeCode: "game",
    meetingPoint: "线上语音房",
    scheduleText: "周五、周六 21:00-23:30",
    contactNote: "优先看近两周在线时间是否稳定",
    maxMembers: 5,
    status: PartnerPostStatus.OPEN,
  });
  const post5Id = await ensurePartnerPost({
    title: "校队训练恢复跑搭子",
    content: "恢复训练阶段，节奏偏稳定耐力，名额暂满但可候补。",
    ownerId: users.runner.id,
    typeCode: "sports",
    meetingPoint: "北操场检录区",
    scheduleText: "周二、周四 18:20",
    contactNote: "有基础优先，候补同学可先旁听一周",
    maxMembers: 2,
    status: PartnerPostStatus.OPEN,
  });

  await syncTimestamps("PartnerPost", post1Id, daysAgo(14, 18), daysAgo(1, 18));
  await syncTimestamps("PartnerPost", post2Id, daysAgo(12, 19), daysAgo(2, 20));
  await syncTimestamps("PartnerPost", post3Id, daysAgo(8, 7), daysAgo(1, 8));
  await syncTimestamps("PartnerPost", post4Id, daysAgo(6, 21), daysAgo(1, 21));
  await syncTimestamps("PartnerPost", post5Id, daysAgo(7, 17), daysAgo(1, 18));

  await upsertPartnerApplication({
    postId: post3Id,
    applicantId: users.graduate.id,
    message: "我能提供一些面试英文表达素材。",
    status: ApplicationStatus.ACCEPTED,
    reviewedById: users.classRep.id,
  });
  await upsertPartnerApplication({
    postId: post3Id,
    applicantId: users.student2.id,
    message: "想改善自我介绍和表达速度。",
    status: ApplicationStatus.ACCEPTED,
    reviewedById: users.classRep.id,
  });
  await upsertPartnerApplication({
    postId: post3Id,
    applicantId: users.runner.id,
    message: "早上时间稳定，可以长期参与。",
    status: ApplicationStatus.WAITLIST,
  });
  await upsertPartnerApplication({
    postId: post4Id,
    applicantId: users.peer.id,
    message: "我会做复盘和对局记录。",
    status: ApplicationStatus.ACCEPTED,
    reviewedById: users.gamer.id,
  });
  await upsertPartnerApplication({
    postId: post4Id,
    applicantId: users.student1.id,
    message: "晚上固定在线，可以补辅助位。",
    status: ApplicationStatus.ACCEPTED,
    reviewedById: users.gamer.id,
  });
  await upsertPartnerApplication({
    postId: post4Id,
    applicantId: users.helper.id,
    message: "我更擅长指挥和节奏控制。",
    status: ApplicationStatus.PENDING,
  });
  await upsertPartnerApplication({
    postId: post5Id,
    applicantId: users.owner.id,
    message: "我体能基础一般，愿意从候补开始。",
    status: ApplicationStatus.ACCEPTED,
    reviewedById: users.runner.id,
  });
  await upsertPartnerApplication({
    postId: post5Id,
    applicantId: users.student2.id,
    message: "如果有人退出我可以立刻补位。",
    status: ApplicationStatus.WAITLIST,
  });

  const ricePlaceId = await ensureMapPlace({
    categoryCode: "food",
    locationType: MapPlaceLocationType.CANTEEN_WINDOW,
    title: "二食堂一楼 3 号窗口·轻食盖饭",
    description: "主打低油低盐盖饭，适合健身和减脂同学。",
    address: "安徽信息工程学院 二食堂",
    canteenName: "二食堂",
    canteenFloor: "一楼",
    canteenWindow: "3号窗口",
    creatorId: users.foodie.id,
  });
  const trackPlaceId = await ensureMapPlace({
    categoryCode: "sports_ground",
    locationType: MapPlaceLocationType.MAP_POINT,
    title: "南操场 400 米跑道",
    description: "夜间照明稳定，适合慢跑和间歇训练。",
    address: "安徽信息工程学院 南操场",
    latitude: 31.135311,
    longitude: 118.407402,
    creatorId: users.runner.id,
  });
  const bikeAvoidPlaceId = await ensureMapPlace({
    categoryCode: "avoid",
    locationType: MapPlaceLocationType.MAP_POINT,
    title: "宿舍区共享单车堆积点",
    description: "晚高峰经常堵住人行通道，搬车需要额外时间。",
    address: "安徽信息工程学院 宿舍 7 栋附近",
    latitude: 31.133921,
    longitude: 118.406994,
    creatorId: users.mapDemo.id,
  });

  await syncTimestamps("MapPlace", noodlesPlaceId, daysAgo(18, 12), daysAgo(1, 18));
  await syncTimestamps("MapPlace", studyRoomPlaceId, daysAgo(20, 16), daysAgo(3, 20));
  await syncTimestamps("MapPlace", avoidPlaceId, daysAgo(13, 19), daysAgo(1, 21));
  await syncTimestamps("MapPlace", ricePlaceId, daysAgo(16, 12), daysAgo(2, 18));
  await syncTimestamps("MapPlace", trackPlaceId, daysAgo(14, 18), daysAgo(2, 18));
  await syncTimestamps("MapPlace", bikeAvoidPlaceId, daysAgo(8, 20), daysAgo(2, 21));

  await upsertMapReview({
    placeId: ricePlaceId,
    userId: users.runner.id,
    type: ReviewType.RECOMMEND,
    rating: 4,
    content: "训练日吃比较舒服，蔬菜量也比常规窗口多。",
  });
  await upsertMapReview({
    placeId: ricePlaceId,
    userId: users.foodie.id,
    type: ReviewType.RECOMMEND,
    rating: 5,
    content: "低脂餐里口味算不错的，鸡腿饭很稳定。",
  });
  await upsertMapReview({
    placeId: trackPlaceId,
    userId: users.runner.id,
    type: ReviewType.RECOMMEND,
    rating: 5,
    content: "路面平整，夜间灯光稳定，适合做节奏跑。",
  });
  await upsertMapReview({
    placeId: bikeAvoidPlaceId,
    userId: users.peer.id,
    type: ReviewType.WARN,
    rating: 2,
    content: "傍晚挪车很费时间，回宿舍建议提前两分钟绕路。",
  });

  await clearSeededArtifacts();
  await createSeedNotification({
    userId: users.student1.id,
    actorId: users.graduate.id,
    type: "QUESTION_ANSWER_RECEIVED",
    title: "你的问题收到了新回答",
    content: "《春招简历想找人互相挑错，有推荐的流程吗？》收到了学长建议。",
    link: `/questions/${await ensureQuestion("春招简历想找人互相挑错，有推荐的流程吗？", "目前一页版基本写完了，想找同学或学长一起做 15 分钟快速点评。", users.student1.id)}`,
    createdAt: daysAgo(1, 9),
  });
  await createSeedNotification({
    userId: users.foodie.id,
    actorId: users.student1.id,
    type: "PARTNER_APPLICATION_RECEIVED",
    title: "你的搭子需求收到了新申请",
    content: "《周末美食探店搭子（示例）》有同学申请加入。",
    link: "/partners",
    createdAt: daysAgo(1, 19),
  });
  await createSeedNotification({
    userId: users.admin.id,
    actorId: users.admin.id,
    type: "SYSTEM_ADMIN_SUMMARY",
    title: "治理中心已产生新的审计记录",
    content: "今日已有内容治理与活动可见性调整记录。",
    link: "/admin",
    createdAt: daysAgo(1, 11),
  });
  await createSeedAuditLog({
    action: "QUESTION_SOFT_DELETE",
    targetType: "QUESTION",
    targetId: deletedQuestionId,
    actorId: users.admin.id,
    createdAt: daysAgo(4, 18),
    detail: {
      reason: "涉及不当代取与收费内容",
      title: "校门口代取快递收费合理吗？",
    },
  });
  await createSeedAuditLog({
    action: "ANSWER_SOFT_DELETE",
    targetType: "ANSWER",
    targetId: deletedAnswerId,
    actorId: users.admin.id,
    createdAt: daysAgo(15, 8),
    detail: {
      reason: "无建设性且带有攻击性",
      questionTitle: "校园网晚高峰掉线怎么排查？",
    },
  });
  await createSeedAuditLog({
    action: "ACTIVITY_HIDE",
    targetType: "ACTIVITY",
    targetId: hiddenActivityId,
    actorId: users.admin.id,
    createdAt: daysAgo(1, 11),
    detail: {
      reason: "场地审批未完成",
      title: "校园二手市集筹备会",
    },
  });

  const [questionCount, answerCount, activityCount, partnerPostCount, mapPlaceCount, mapReviewCount, notificationCount, auditLogCount] =
    await prisma.$transaction([
      prisma.question.count(),
      prisma.answer.count(),
      prisma.activity.count(),
      prisma.partnerPost.count(),
      prisma.mapPlace.count(),
      prisma.mapReview.count(),
      prisma.notification.count(),
      prisma.adminAuditLog.count(),
    ]);

  console.log(
    JSON.stringify(
      {
        ok: true,
        summary: {
          users: Object.keys(users).length,
          questions: questionCount,
          answers: answerCount,
          activities: activityCount,
          partnerPosts: partnerPostCount,
          mapPlaces: mapPlaceCount,
          mapReviews: mapReviewCount,
          notifications: notificationCount,
          adminAuditLogs: auditLogCount,
        },
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
