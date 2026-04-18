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
    imageAlt: "校园步道上的学生",
  },
  questionListHero: {
    imageSrc: scene("library-question"),
    imageAlt: "图书馆里的提问讨论",
  },
  activityListHero: {
    imageSrc: scene("event-stage"),
    imageAlt: "校园活动现场",
  },
  partnerListHero: {
    imageSrc: scene("partner-brainstorm"),
    imageAlt: "几位同学正在讨论",
  },
  questionCreate: {
    imageSrc: scene("library-solo"),
    imageAlt: "正在整理问题的学生",
  },
  activityCreate: {
    imageSrc: scene("event-planner"),
    imageAlt: "正在安排活动日程的学生",
  },
  partnerCreate: {
    imageSrc: scene("team-schedule"),
    imageAlt: "正在对时间安排的同学",
  },
  questionDetail: {
    imageSrc: scene("teaching-board"),
    imageAlt: "正在讲题的同学",
  },
  partnerDetail: {
    imageSrc: scene("team-review"),
    imageAlt: "正在讨论任务分工的同学",
  },
  mapScene: {
    imageSrc: scene("map-kiosk"),
    imageAlt: "查看校园地图的学生",
  },
  notificationScene: {
    imageSrc: scene("notification-mail"),
    imageAlt: "查看消息提醒的学生",
  },
  workspaceScene: {
    imageSrc: scene("workspace-focus"),
    imageAlt: "在桌前整理记录的学生",
  },
  carousel: [
    {
      id: "campus-overview",
      eyebrow: "首页",
      title: "最近更新",
      description: "新问题、新活动、通知和待办都会出现在这里。",
      imageSrc: scene("entry-gate"),
      imageAlt: "校园入口",
      href: "/",
      cta: "去首页",
      stats: ["最近发布", "我的待办", "新通知"],
    },
    {
      id: "question-overview",
      eyebrow: "问答",
      title: "最近在问什么",
      description: "可以按标签找问题，也能直接看新回复。",
      imageSrc: scene("study-circle"),
      imageAlt: "正在讨论问题的学生",
      href: "/questions",
      cta: "去问答",
      stats: ["新问题", "新回复", "常用标签"],
    },
    {
      id: "activity-overview",
      eyebrow: "活动",
      title: "最近的活动",
      description: "时间、地点和报名人数都写在卡片里。",
      imageSrc: scene("event-lawn"),
      imageAlt: "草地上的校园活动",
      href: "/activities",
      cta: "去活动",
      stats: ["开始时间", "活动地点", "报名人数"],
    },
    {
      id: "partner-overview",
      eyebrow: "搭子",
      title: "最近在招人",
      description: "帖子里会写类型、人数和申请状态。",
      imageSrc: scene("team-laptop"),
      imageAlt: "围着电脑讨论的同学",
      href: "/partners",
      cta: "去搭子",
      stats: ["招募类型", "申请状态", "剩余名额"],
    },
    {
      id: "signal-overview",
      eyebrow: "通知",
      title: "最近的提醒",
      description: "回答、报名和申请变化都会在这里出现。",
      imageSrc: scene("notification-phone"),
      imageAlt: "查看手机通知的学生",
      href: "/notifications",
      cta: "去通知",
      stats: ["未读通知", "报名提醒", "申请消息"],
    },
  ],
};
