import {
  ApplicationStatus,
  PartnerPostStatus,
  PrismaClient,
  RegistrationStatus,
  Role,
} from "@prisma/client";
import { defaultPartnerTypes } from "../src/constants/partner-types";

const prisma = new PrismaClient();
const baseNow = new Date("2026-03-26T10:00:00.000Z");

type ShowcaseUser = {
  key: string;
  email: string;
  name: string;
  role?: Role;
};

function hoursAfter(value: Date, hours: number) {
  return new Date(value.getTime() + hours * 60 * 60 * 1000);
}

function daysAgo(days: number, hour = 19) {
  return new Date(baseNow.getTime() - days * 24 * 60 * 60 * 1000 + hour * 60 * 60 * 1000);
}

function daysFromNow(days: number, hour = 19) {
  return new Date(baseNow.getTime() + days * 24 * 60 * 60 * 1000 + hour * 60 * 60 * 1000);
}

async function ensurePartnerTypes() {
  for (const item of defaultPartnerTypes) {
    await prisma.partnerType.upsert({
      where: { code: item.code },
      update: { name: item.name, isActive: true, sortOrder: item.sortOrder },
      create: { code: item.code, name: item.name, isActive: true, sortOrder: item.sortOrder },
    });
  }
}

async function ensureUsers() {
  const users: ShowcaseUser[] = [
    { key: "ops", email: "showcase-ops@local.test", name: "运营同学阿澈", role: Role.ADMIN },
    { key: "study", email: "showcase-study@local.test", name: "高数互助小林" },
    { key: "runner", email: "showcase-runner@local.test", name: "夜跑社阿序" },
    { key: "career", email: "showcase-career@local.test", name: "求职互助阿禾" },
    { key: "product", email: "showcase-product@local.test", name: "产品共创阿远" },
    { key: "helper", email: "showcase-helper@local.test", name: "校园代办阿柚" },
    { key: "pickup", email: "showcase-pickup@local.test", name: "快递互助阿航" },
    { key: "photo", email: "showcase-photo@local.test", name: "摄影社阿蓝" },
    { key: "food", email: "showcase-food@local.test", name: "探店小周" },
    { key: "game", email: "showcase-game@local.test", name: "上分搭子阿哲" },
    { key: "english", email: "showcase-english@local.test", name: "英语角阿宁" },
    { key: "graduate", email: "showcase-graduate@local.test", name: "毕设学长阿峰" },
  ];

  const result = new Map<string, { id: string; name: string | null }>();

  for (const item of users) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: {
        name: item.name,
        role: item.role ?? Role.USER,
        emailVerifiedAt: daysAgo(30, 9),
        emailNotificationsEnabled: true,
      },
      create: {
        email: item.email,
        name: item.name,
        role: item.role ?? Role.USER,
        emailVerifiedAt: daysAgo(30, 9),
        emailNotificationsEnabled: true,
      },
      select: {
        id: true,
        name: true,
      },
    });

    result.set(item.key, user);
  }

  return result;
}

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
    return prisma.activity.update({
      where: { id: existing.id },
      data: {
        content: payload.content,
        location: payload.location,
        startAt: payload.startAt,
        endAt: payload.endAt,
        capacity: payload.capacity ?? null,
        isHidden: false,
        hiddenAt: null,
        hiddenById: null,
      },
      select: { id: true },
    });
  }

  return prisma.activity.create({
    data: {
      title: payload.title,
      content: payload.content,
      location: payload.location,
      startAt: payload.startAt,
      endAt: payload.endAt,
      capacity: payload.capacity ?? null,
      organizerId: payload.organizerId,
    },
    select: { id: true },
  });
}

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
    throw new Error(`Missing partner type: ${payload.typeCode}`);
  }

  const existing = await prisma.partnerPost.findFirst({
    where: {
      title: payload.title,
      ownerId: payload.ownerId,
    },
    select: { id: true },
  });

  if (existing) {
    return prisma.partnerPost.update({
      where: { id: existing.id },
      data: {
        typeId: type.id,
        content: payload.content,
        meetingPoint: payload.meetingPoint ?? null,
        scheduleText: payload.scheduleText ?? null,
        contactNote: payload.contactNote ?? null,
        maxMembers: payload.maxMembers ?? null,
        status: payload.status ?? PartnerPostStatus.OPEN,
      },
      select: { id: true },
    });
  }

  return prisma.partnerPost.create({
    data: {
      typeId: type.id,
      title: payload.title,
      content: payload.content,
      ownerId: payload.ownerId,
      meetingPoint: payload.meetingPoint ?? null,
      scheduleText: payload.scheduleText ?? null,
      contactNote: payload.contactNote ?? null,
      maxMembers: payload.maxMembers ?? null,
      status: payload.status ?? PartnerPostStatus.OPEN,
    },
    select: { id: true },
  });
}

async function upsertApplication(payload: {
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
      message: payload.message ?? null,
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
      message: payload.message ?? null,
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

async function main() {
  await ensurePartnerTypes();
  const users = await ensureUsers();

  const activities = [
    {
      title: "周一晚算法冲刺自习",
      content: "围绕高频题型做两小时冲刺复盘，现场按基础和进阶两组分层讨论。",
      location: "图书馆 302",
      startAt: daysFromNow(1, 19),
      endAt: hoursAfter(daysFromNow(1, 19), 2),
      capacity: 28,
      organizerId: users.get("study")!.id,
      registrations: ["graduate", "product", "career", "english"],
    },
    {
      title: "毕设答辩 PPT 急救工坊",
      content: "针对封面、结构、成果展示和问答环节做快速体检，适合临近答辩同学。",
      location: "双创中心 105",
      startAt: daysFromNow(2, 18),
      endAt: hoursAfter(daysFromNow(2, 18), 2),
      capacity: 20,
      organizerId: users.get("graduate")!.id,
      registrations: ["study", "product", "career"],
    },
    {
      title: "周末羽毛球补位局",
      content: "主打轻竞技和固定节奏，缺 2 名可稳定参加的补位同学。",
      location: "体育馆 B 区",
      startAt: daysFromNow(3, 15),
      endAt: hoursAfter(daysFromNow(3, 15), 2),
      capacity: 12,
      organizerId: users.get("runner")!.id,
      registrations: ["helper", "food", "game"],
    },
    {
      title: "英语口语晨读角",
      content: "每天 30 分钟英文晨读和简短表达训练，适合面试与四六级口语准备。",
      location: "图书馆一楼东侧",
      startAt: daysFromNow(1, 7),
      endAt: hoursAfter(daysFromNow(1, 7), 1),
      capacity: 16,
      organizerId: users.get("english")!.id,
      registrations: ["study", "career", "graduate"],
    },
    {
      title: "春招简历互改夜场",
      content: "现场做一页简历互评，重点看项目表达、量化结果和岗位匹配。",
      location: "教学楼 B203",
      startAt: daysFromNow(4, 19),
      endAt: hoursAfter(daysFromNow(4, 19), 2),
      capacity: 24,
      organizerId: users.get("career")!.id,
      registrations: ["graduate", "product", "study", "helper"],
    },
    {
      title: "校园摄影春景采风",
      content: "围绕操场、图书馆与生活区拍春日氛围素材，适合新手入门。",
      location: "图书馆门口集合",
      startAt: daysFromNow(5, 16),
      endAt: hoursAfter(daysFromNow(5, 16), 3),
      capacity: 18,
      organizerId: users.get("photo")!.id,
      registrations: ["food", "product", "english"],
    },
    {
      title: "AI 产品共创夜谈",
      content: "以校园业务为例讨论 AI 助手、流程嵌入与产品落地，适合做项目复盘。",
      location: "双创中心 101",
      startAt: daysFromNow(6, 19),
      endAt: hoursAfter(daysFromNow(6, 19), 2),
      capacity: 36,
      organizerId: users.get("product")!.id,
      registrations: ["graduate", "study", "career", "game", "helper"],
    },
    {
      title: "校园夜跑配速分组",
      content: "按 4 公里、6 公里和恢复跑三组安排，适合刚恢复训练同学。",
      location: "南操场检录区",
      startAt: daysFromNow(2, 20),
      endAt: hoursAfter(daysFromNow(2, 20), 2),
      capacity: 22,
      organizerId: users.get("runner")!.id,
      registrations: ["pickup", "study", "career"],
    },
    {
      title: "Python 数据分析速练",
      content: "用一晚时间快速补齐清洗、可视化和结果汇报三段式流程。",
      location: "实验楼 407",
      startAt: daysFromNow(7, 19),
      endAt: hoursAfter(daysFromNow(7, 19), 2),
      capacity: 26,
      organizerId: users.get("product")!.id,
      registrations: ["study", "graduate", "english"],
    },
    {
      title: "期末高数复盘讲堂",
      content: "聚焦错题类型和复盘方法，不再只讲题，重点整理如何避免重复失误。",
      location: "教学楼 C102",
      startAt: daysFromNow(8, 18),
      endAt: hoursAfter(daysFromNow(8, 18), 2),
      capacity: 30,
      organizerId: users.get("study")!.id,
      registrations: ["pickup", "helper", "english", "food"],
    },
    {
      title: "快递代取协作说明会",
      content: "讨论顺路代取、取件码交接、费用约定和风险提示，规范校园互助流程。",
      location: "生活区共享空间",
      startAt: daysFromNow(4, 17),
      endAt: hoursAfter(daysFromNow(4, 17), 2),
      capacity: 20,
      organizerId: users.get("pickup")!.id,
      registrations: ["helper", "food", "runner"],
    },
    {
      title: "求职模拟面试连练",
      content: "三轮模拟面试加一轮复盘，适合准备春招和暑期实习的同学。",
      location: "教学楼 A401",
      startAt: daysFromNow(9, 18),
      endAt: hoursAfter(daysFromNow(9, 18), 2),
      capacity: 16,
      organizerId: users.get("career")!.id,
      registrations: ["graduate", "english", "study"],
    },
  ];

  for (const activity of activities) {
    const created = await ensureActivity({
      title: activity.title,
      content: activity.content,
      location: activity.location,
      startAt: activity.startAt,
      endAt: activity.endAt,
      capacity: activity.capacity,
      organizerId: activity.organizerId,
    });

    for (const key of activity.registrations) {
      await upsertRegistration(created.id, users.get(key)!.id, RegistrationStatus.REGISTERED);
    }
  }

  const posts = [
    {
      title: "北门快递代取顺路单",
      content: "下午 5 点后可顺路代取北门快递，优先生活区 3-8 栋，同步回传取件照片。",
      ownerId: users.get("pickup")!.id,
      typeCode: "pickup",
      meetingPoint: "北门快递点",
      scheduleText: "工作日 17:20-18:00",
      contactNote: "先站内信说明宿舍楼与快递公司",
      maxMembers: 6,
      applications: [
        { key: "food", status: ApplicationStatus.ACCEPTED, message: "我这周都有晚课，想找稳定代取。" },
        { key: "helper", status: ApplicationStatus.ACCEPTED, message: "可互相拼单，减少来回跑。" },
        { key: "career", status: ApplicationStatus.WAITLIST, message: "周四和周五需求会比较多。" },
      ],
    },
    {
      title: "线代一对一串讲补位",
      content: "重点补齐特征值、二次型和相似对角化，适合考前最后一周查漏补缺。",
      ownerId: users.get("study")!.id,
      typeCode: "tutoring",
      meetingPoint: "图书馆四楼研讨间",
      scheduleText: "周三、周五 19:00-21:00",
      contactNote: "请先说明当前掌握情况和目标分数",
      maxMembers: 3,
      applications: [
        { key: "english", status: ApplicationStatus.ACCEPTED, message: "我想重点补特征值题型。" },
        { key: "pickup", status: ApplicationStatus.PENDING, message: "基础一般，但愿意配合刷题。" },
      ],
    },
    {
      title: "Next.js 毕设项目协作补位",
      content: "需要一位熟悉前端样式或接口联调的同学，一起补齐交付细节与答辩材料。",
      ownerId: users.get("product")!.id,
      typeCode: "project",
      meetingPoint: "线上协作 + 图书馆三楼",
      scheduleText: "本周连续推进，晚间为主",
      contactNote: "请附上擅长方向和最近可投入时段",
      maxMembers: 2,
      applications: [
        { key: "graduate", status: ApplicationStatus.ACCEPTED, message: "我能补答辩文档和测试链路。" },
        { key: "career", status: ApplicationStatus.WAITLIST, message: "这两天可补需求文档和演示稿。" },
      ],
    },
    {
      title: "打印资料与占座代办",
      content: "适合白天课满的同学，支持打印、资料代拿和研讨室签到排队提醒。",
      ownerId: users.get("helper")!.id,
      typeCode: "errand",
      meetingPoint: "图书馆大厅服务台",
      scheduleText: "工作日中午 12:00-13:30",
      contactNote: "优先站内确认资料页数和领取时间",
      maxMembers: 5,
      applications: [
        { key: "study", status: ApplicationStatus.ACCEPTED, message: "周三中午想代打实验报告。" },
        { key: "food", status: ApplicationStatus.PENDING, message: "需要帮忙拿下打印好的简历。" },
      ],
    },
    {
      title: "春招模拟面试互练",
      content: "每次两人轮流问答 20 分钟，再做 10 分钟复盘，适合产品和开发岗位。",
      ownerId: users.get("career")!.id,
      typeCode: "interview",
      meetingPoint: "教学楼 B205",
      scheduleText: "周二、周四 20:00-21:30",
      contactNote: "请带上目标岗位 JD 或常投递方向",
      maxMembers: 4,
      applications: [
        { key: "graduate", status: ApplicationStatus.ACCEPTED, message: "我准备前端开发岗，想练项目表达。" },
        { key: "english", status: ApplicationStatus.ACCEPTED, message: "希望重点练英文自我介绍。" },
        { key: "product", status: ApplicationStatus.WAITLIST, message: "可补问题拆解和产品案例面试。" },
      ],
    },
    {
      title: "高数冲刺学习搭子",
      content: "按章节拆分任务，每次碰头前先自学，见面后只做错题复盘和互问互答。",
      ownerId: users.get("study")!.id,
      typeCode: "study",
      meetingPoint: "图书馆二楼安静区",
      scheduleText: "周一到周四 18:30-20:30",
      contactNote: "接受临近考试的高频见面节奏",
      maxMembers: 4,
      applications: [
        { key: "pickup", status: ApplicationStatus.ACCEPTED, message: "我想重点补微分方程和级数。" },
        { key: "helper", status: ApplicationStatus.WAITLIST, message: "时间稳定，愿意做每日复盘。" },
      ],
    },
    {
      title: "操场间歇跑训练搭子",
      content: "主打有氧恢复与间歇结合，适合想重启训练但不想一个人坚持的同学。",
      ownerId: users.get("runner")!.id,
      typeCode: "sports",
      meetingPoint: "南操场看台下",
      scheduleText: "周二、周六 18:20",
      contactNote: "请先说明当前能接受的距离和配速",
      maxMembers: 3,
      applications: [
        { key: "pickup", status: ApplicationStatus.ACCEPTED, message: "我想从 4 公里恢复开始。" },
        { key: "food", status: ApplicationStatus.PENDING, message: "配速慢一点也可以长期跟。" },
      ],
    },
    {
      title: "周末新店踩点饭搭子",
      content: "想固定每周去一家校内外新店，顺便做口味和性价比记录。",
      ownerId: users.get("food")!.id,
      typeCode: "food",
      meetingPoint: "东门集合",
      scheduleText: "周六 17:30",
      contactNote: "先说能不能吃辣和预算区间",
      maxMembers: 5,
      applications: [
        { key: "photo", status: ApplicationStatus.ACCEPTED, message: "我可以顺便补拍探店图。" },
        { key: "study", status: ApplicationStatus.WAITLIST, message: "周末时间灵活，能长期参加。" },
      ],
    },
    {
      title: "双排补位上分搭子",
      content: "固定晚间双排，要求沟通稳定、能复盘，不接受纯情绪输出型队友。",
      ownerId: users.get("game")!.id,
      typeCode: "game",
      meetingPoint: "线上语音房",
      scheduleText: "周三、周五 21:00-23:00",
      contactNote: "请说明常用位置和在线时段",
      maxMembers: 4,
      applications: [
        { key: "product", status: ApplicationStatus.ACCEPTED, message: "我主打辅助位，能做复盘记录。" },
        { key: "helper", status: ApplicationStatus.PENDING, message: "晚上在线稳定，可轮补位置。" },
      ],
    },
    {
      title: "作品集互评与改版小组",
      content: "每次带一个项目做互评，重点改结构、展示重点和叙事逻辑。",
      ownerId: users.get("career")!.id,
      typeCode: "project",
      meetingPoint: "双创中心公共区",
      scheduleText: "周日 14:00-16:00",
      contactNote: "建议带电脑和当前作品链接",
      maxMembers: 6,
      applications: [
        { key: "product", status: ApplicationStatus.ACCEPTED, message: "我可以补结构和表达层建议。" },
        { key: "graduate", status: ApplicationStatus.ACCEPTED, message: "想重点改项目成果展示。" },
        { key: "photo", status: ApplicationStatus.WAITLIST, message: "我能补展示图和视觉梳理。" },
      ],
    },
  ];

  for (const post of posts) {
    const created = await ensurePartnerPost({
      title: post.title,
      content: post.content,
      ownerId: post.ownerId,
      typeCode: post.typeCode,
      meetingPoint: post.meetingPoint,
      scheduleText: post.scheduleText,
      contactNote: post.contactNote,
      maxMembers: post.maxMembers,
      status: PartnerPostStatus.OPEN,
    });

    for (const application of post.applications) {
      await upsertApplication({
        postId: created.id,
        applicantId: users.get(application.key)!.id,
        message: application.message,
        status: application.status,
        reviewedById:
          application.status === ApplicationStatus.PENDING || application.status === ApplicationStatus.WAITLIST
            ? undefined
            : post.ownerId,
      });
    }
  }

  const [activityCount, partnerPostCount, typeCount] = await prisma.$transaction([
    prisma.activity.count(),
    prisma.partnerPost.count(),
    prisma.partnerType.count({ where: { isActive: true } }),
  ]);

  console.log(
    JSON.stringify(
      {
        ok: true,
        summary: {
          activePartnerTypes: typeCount,
          totalActivities: activityCount,
          totalPartnerPosts: partnerPostCount,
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
