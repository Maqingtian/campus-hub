import {
  ApplicationStatus,
  PartnerPostStatus,
  PrismaClient,
  RegistrationStatus,
  Role,
} from "@prisma/client";

const prisma = new PrismaClient();

type DemoUser = {
  id: string;
  email: string;
  name: string;
};

// 保证演示账号存在，便于跨模块构造关联数据。
async function ensureDemoUsers() {
  const users: Array<Omit<DemoUser, "id">> = [
    { email: "qa-demo-owner@local", name: "校园助手甲" },
    { email: "qa-demo-helper@local", name: "校园助手乙" },
    { email: "qa-demo-peer@local", name: "校园助手丙" },
  ];

  const result: DemoUser[] = [];

  for (const item of users) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: {
        name: item.name,
        role: Role.USER,
      },
      create: {
        email: item.email,
        name: item.name,
        role: Role.USER,
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    result.push({
      id: user.id,
      email: user.email ?? item.email,
      name: user.name ?? item.name,
    });
  }

  return {
    owner: result[0],
    helper: result[1],
    peer: result[2],
  };
}

// 按标题和作者确保问题存在，避免重复插入。
async function ensureQuestion(title: string, content: string, authorId: string) {
  const existing = await prisma.question.findFirst({
    where: {
      title,
      authorId,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (existing) {
    return existing.id;
  }

  const created = await prisma.question.create({
    data: { title, content, authorId },
    select: { id: true },
  });

  return created.id;
}

// 按问题、作者、内容去重写入回答。
async function ensureAnswer(questionId: string, authorId: string, content: string) {
  const existing = await prisma.answer.findFirst({
    where: {
      questionId,
      authorId,
      content,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (existing) {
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
    return existing.id;
  }

  const created = await prisma.activity.create({
    data: payload,
    select: { id: true },
  });

  return created.id;
}

// 统一设置活动报名状态，便于构造已报名/已取消等场景。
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
      reviewedAt: payload.status === ApplicationStatus.PENDING ? null : new Date(),
      reviewedById: payload.status === ApplicationStatus.PENDING ? null : payload.reviewedById ?? null,
    },
    create: {
      postId: payload.postId,
      applicantId: payload.applicantId,
      message: payload.message,
      status: payload.status,
      reviewedAt: payload.status === ApplicationStatus.PENDING ? null : new Date(),
      reviewedById: payload.status === ApplicationStatus.PENDING ? null : payload.reviewedById ?? null,
    },
  });
}

async function main() {
  const users = await ensureDemoUsers();

  const question1Id = await ensureQuestion(
    "校内自习室晚上几点关门？",
    "最近准备复习算法，想确认教学楼和图书馆自习区的关闭时间，避免白跑。",
    users.owner.id,
  );
  const question2Id = await ensureQuestion(
    "数据结构期末复习怎么安排更高效？",
    "目前只做完线性表和树，图和排序还没系统过。有没有适合一周冲刺的计划？",
    users.helper.id,
  );
  await ensureQuestion(
    "图书馆打印价格是多少？",
    "准备打印课程资料，想知道单双面和彩色的大致价格区间。",
    users.peer.id,
  );

  await ensureAnswer(question1Id, users.helper.id, "图书馆一楼自习区通常 22:30 关闭，考试周可能延长。");
  await ensureAnswer(question1Id, users.peer.id, "教学楼自习教室多数在 22:00 左右清场，建议提前确认保安通知。");
  await ensureAnswer(question2Id, users.owner.id, "建议先按“树->图->排序”刷题，每晚做 30 分钟错题回顾。");

  const now = Date.now();
  const activity1Id = await ensureActivity({
    title: "周三晚算法刷题自习",
    content: "面向期中考试的算法题集中训练，现场会分难度讲解题思路。",
    location: "图书馆 302 研讨室",
    startAt: new Date(now + 2 * 24 * 60 * 60 * 1000),
    endAt: new Date(now + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
    capacity: 20,
    organizerId: users.owner.id,
  });
  const activity2Id = await ensureActivity({
    title: "校园晨跑打卡",
    content: "每周五早晨 6:40 南门集合，轻松跑 3km，适合新手。",
    location: "操场南门",
    startAt: new Date(now + 4 * 24 * 60 * 60 * 1000),
    endAt: new Date(now + 4 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
    capacity: 30,
    organizerId: users.helper.id,
  });
  await ensureActivity({
    title: "课程设计经验分享（往期）",
    content: "已结束场次，保留用于页面展示“已结束”活动状态。",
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
    maxMembers: 2,
    status: PartnerPostStatus.OPEN,
  });
  const post2Id = await ensurePartnerPost({
    title: "晚饭后羽毛球搭子",
    content: "工作日 19:30-20:30 打球，偏休闲强度，欢迎新手。",
    ownerId: users.helper.id,
    typeCode: "sports",
    maxMembers: 4,
    status: PartnerPostStatus.OPEN,
  });
  await ensurePartnerPost({
    title: "周末美食探店搭子（示例）",
    content: "用于演示已关闭需求，实际不再接收新申请。",
    ownerId: users.peer.id,
    typeCode: "food",
    maxMembers: 3,
    status: PartnerPostStatus.CLOSED,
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
    status: ApplicationStatus.PENDING,
  });
  await upsertPartnerApplication({
    postId: post2Id,
    applicantId: users.owner.id,
    message: "球拍可自带，主要想规律运动。",
    status: ApplicationStatus.REJECTED,
    reviewedById: users.helper.id,
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        summary: {
          users: 3,
          questions: 3,
          activities: 3,
          partnerPosts: 3,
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
