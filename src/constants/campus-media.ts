type MediaAsset = {
  imageSrc: string;
  imageAlt: string;
};

type CarouselSlide = MediaAsset & {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  stats: string[];
};

const scene = (name: string): string => `/illustrations/campus-scenes/${name}.svg`;

export const campusMedia: {
  loginHero: MediaAsset;
  questionListHero: MediaAsset;
  activityListHero: MediaAsset;
  partnerListHero: MediaAsset;
  questionCreate: MediaAsset;
  activityCreate: MediaAsset;
  partnerCreate: MediaAsset;
  questionDetail: MediaAsset;
  partnerDetail: MediaAsset;
  mapScene: MediaAsset;
  notificationScene: MediaAsset;
  workspaceScene: MediaAsset;
  carousel: CarouselSlide[];
} = {
  loginHero: {
    imageSrc: scene("walkway-friends"),
    imageAlt: "卡通风格的校园步道与结伴学生场景",
  },
  questionListHero: {
    imageSrc: scene("library-question"),
    imageAlt: "卡通风格的图书馆提问与讨论场景",
  },
  activityListHero: {
    imageSrc: scene("event-stage"),
    imageAlt: "卡通风格的校园活动现场与参与场景",
  },
  partnerListHero: {
    imageSrc: scene("partner-brainstorm"),
    imageAlt: "卡通风格的团队共创与协作场景",
  },
  questionCreate: {
    imageSrc: scene("library-solo"),
    imageAlt: "卡通风格的安静阅读与问题整理场景",
  },
  activityCreate: {
    imageSrc: scene("event-planner"),
    imageAlt: "卡通风格的活动策划与日程编排场景",
  },
  partnerCreate: {
    imageSrc: scene("team-schedule"),
    imageAlt: "卡通风格的团队排期与分工协作场景",
  },
  questionDetail: {
    imageSrc: scene("teaching-board"),
    imageAlt: "卡通风格的讲解答疑与经验分享场景",
  },
  partnerDetail: {
    imageSrc: scene("team-review"),
    imageAlt: "卡通风格的项目复盘与协同推进场景",
  },
  mapScene: {
    imageSrc: scene("map-kiosk"),
    imageAlt: "卡通风格的校园导览与路线指引场景",
  },
  notificationScene: {
    imageSrc: scene("notification-mail"),
    imageAlt: "卡通风格的消息提醒与邮件触达场景",
  },
  workspaceScene: {
    imageSrc: scene("workspace-focus"),
    imageAlt: "卡通风格的个人工作台与任务聚焦场景",
  },
  carousel: [
    {
      id: "campus-overview",
      eyebrow: "校园总览",
      title: "把校园热点、协作与日常动态放进同一块首页",
      description: "问答、活动、搭子、地图与通知不再分散查找，打开首页就能先看清今天最值得处理的事。",
      imageSrc: scene("entry-gate"),
      imageAlt: "卡通风格的校园入口与迎新场景",
      href: "/",
      cta: "查看首页总览",
      stats: ["热点先看", "模块联动", "一屏总览"],
    },
    {
      id: "question-overview",
      eyebrow: "知识社区",
      title: "让问题被持续回应，让经验真正留下来",
      description: "从课程难点到校园生活，提问、追问和回答会在这里沉淀成更有价值的社区内容。",
      imageSrc: scene("study-circle"),
      imageAlt: "卡通风格的学习小组讨论与知识交流场景",
      href: "/questions",
      cta: "进入问答区",
      stats: ["提问沉淀", "回答协作", "经验复用"],
    },
    {
      id: "activity-overview",
      eyebrow: "活动广场",
      title: "让每一场校园活动更容易被发现、报名和参与",
      description: "时间、地点、容量和报名热度同步可见，活动从预热到落地都更有秩序。",
      imageSrc: scene("event-lawn"),
      imageAlt: "卡通风格的草坪活动与学生参与场景",
      href: "/activities",
      cta: "查看活动",
      stats: ["活动发现", "报名节奏", "现场氛围"],
    },
    {
      id: "partner-overview",
      eyebrow: "校园协作",
      title: "把临时组队做成更高效的校园协作网络",
      description: "学习辅导、快递代取、项目共创、求职互助都能在这里找到更合适的搭子。",
      imageSrc: scene("team-laptop"),
      imageAlt: "卡通风格的团队围绕电脑协作场景",
      href: "/partners",
      cta: "查看搭子",
      stats: ["公开招募", "审核流转", "场景更广"],
    },
    {
      id: "signal-overview",
      eyebrow: "消息中心",
      title: "把提醒变成可执行的下一步动作",
      description: "站内通知、邮件同步和 AI 速览一起工作，让重要消息先到位，次要消息不过载。",
      imageSrc: scene("notification-phone"),
      imageAlt: "卡通风格的移动端通知与学生查看场景",
      href: "/notifications",
      cta: "查看通知",
      stats: ["提醒收束", "动作建议", "节奏管理"],
    },
  ],
};
