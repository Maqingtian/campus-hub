"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChatCircleDots, MagicWand, Sparkle } from "@phosphor-icons/react";
import { ArrowRight, Bot, CheckCircle2, Compass, LoaderCircle } from "lucide-react";
import { requestApi } from "@/components/common/api";
import type { AiStatus } from "@/types/ai";

type Viewer = {
  name: string | null;
  email: string | null;
  role: string | null;
} | null;

type DashboardDigest = {
  viewer: {
    isLoggedIn: boolean;
    name: string | null;
    role: string | null;
  };
  metrics: {
    questionCount: number;
    answerCount: number;
    activityCount: number;
    partnerPostCount: number;
    mapPlaceCount: number;
  };
  community: {
    hotTags: Array<{
      id: string;
      name: string;
      slug: string;
      questionCount: number;
    }>;
    recentEvents: Array<{
      id: string;
      title: string;
      type: string;
      createdAt: string;
    }>;
    moderation: {
      deletedQuestions: number;
      deletedAnswers: number;
      hiddenActivities: number;
      auditCount: number;
    } | null;
  };
  latest: {
    activities: Array<{
      id: string;
      title: string;
      registeredCount: number;
      startAt: string;
    }>;
    partnerPosts: Array<{
      id: string;
      title: string;
      status: "OPEN" | "CLOSED";
      type: {
        name: string;
      };
    }>;
    mapPlaces: Array<{
      id: string;
      title: string;
      category: {
        name: string;
      };
    }>;
  };
  todo: {
    unansweredMyQuestions: number;
    upcomingMyRegistrations: number;
    pendingReceivedApplications: number;
    pendingMyApplications: number;
  } | null;
};

type ButlerFocusKey =
  | "dashboard"
  | "questions"
  | "activities"
  | "partners"
  | "map"
  | "notifications"
  | "workspace"
  | "admin"
  | "auth"
  | "ai";

type ButlerSignal = {
  label: string;
  value: string | number;
  note: string;
};

type ButlerConfig = {
  key: ButlerFocusKey;
  eyebrow: string;
  title: string;
  description: string;
  prompt: string;
  promptAlt: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

function resolveFocus(pathname: string): ButlerFocusKey {
  if (pathname.startsWith("/questions")) {
    return "questions";
  }
  if (pathname.startsWith("/activities")) {
    return "activities";
  }
  if (pathname.startsWith("/partners")) {
    return "partners";
  }
  if (pathname.startsWith("/map")) {
    return "map";
  }
  if (pathname === "/notifications" || pathname.startsWith("/settings/notifications")) {
    return "notifications";
  }
  if (pathname === "/me") {
    return "workspace";
  }
  if (pathname.startsWith("/admin")) {
    return "admin";
  }
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password")
  ) {
    return "auth";
  }
  if (pathname.startsWith("/ai")) {
    return "ai";
  }
  return "dashboard";
}

function getButlerConfig(focus: ButlerFocusKey): ButlerConfig {
  const configs: Record<ButlerFocusKey, ButlerConfig> = {
    dashboard: {
      key: "dashboard",
      eyebrow: "AI 助手",
      title: "先看今天最值得处理的事",
      description: "我会结合首页动态、待办和最近更新，帮你把顺序排清楚。",
      prompt: "结合首页动态，帮我看看今天最值得先做的三件事。",
      promptAlt: "基于现在的社区状态，给我一份简短的今日概览。",
      primaryHref: "/",
      primaryLabel: "查看首页",
      secondaryHref: "/questions/new",
      secondaryLabel: "去发一个问题",
    },
    questions: {
      key: "questions",
      eyebrow: "AI 问答助手",
      title: "先找到值得回答的问题",
      description: "我会先看热度、标签和未回复内容，再帮你决定从哪条开始。",
      prompt: "结合当前问答内容，帮我找出最值得先回答的问题。",
      promptAlt: "根据现在的热门标签，帮我推荐几个值得继续聊的话题。",
      primaryHref: "/questions",
      primaryLabel: "查看问答",
      secondaryHref: "/questions/new",
      secondaryLabel: "发一个问题",
    },
    activities: {
      key: "activities",
      eyebrow: "AI 活动助手",
      title: "先看哪些活动更值得去",
      description: "我会结合时间、报名情况和地点，帮你更快判断下一步。",
      prompt: "根据当前活动列表，帮我看看哪些活动值得先关注。",
      promptAlt: "如果想让活动页更热闹一些，下一批活动适合补什么方向？",
      primaryHref: "/activities",
      primaryLabel: "查看活动",
      secondaryHref: "/activities/new",
      secondaryLabel: "发起活动",
    },
    partners: {
      key: "partners",
      eyebrow: "AI 搭子助手",
      title: "先看哪些需求最该跟进",
      description: "我会先把招募热度、待处理申请和你的进度整理出来。",
      prompt: "根据当前搭子需求，帮我看看哪些方向最值得继续发。",
      promptAlt: "从现在的申请情况看，哪些需求最需要尽快处理？",
      primaryHref: "/partners",
      primaryLabel: "查看搭子",
      secondaryHref: "/partners/new",
      secondaryLabel: "发布需求",
    },
    map: {
      key: "map",
      eyebrow: "AI 地图助手",
      title: "先补最有用的地点信息",
      description: "我会结合已有点位和最近更新，帮你找出下一批值得补充的地点。",
      prompt: "根据当前地图内容，帮我整理下一批值得补充的地点。",
      promptAlt: "如果想让地图更好用，哪些分类现在最需要补内容？",
      primaryHref: "/map",
      primaryLabel: "查看地图",
      secondaryHref: "/ai",
      secondaryLabel: "继续对话",
    },
    notifications: {
      key: "notifications",
      eyebrow: "AI 通知助手",
      title: "先把消息理顺，再决定先看哪条",
      description: "我会把提醒压缩成更清楚的待办，帮你少翻一点列表。",
      prompt: "请把我现在最要紧的提醒整理成一份待办。",
      promptAlt: "如果想让通知更清爽一点，现在最适合怎么调？",
      primaryHref: "/notifications",
      primaryLabel: "查看通知",
      secondaryHref: "/settings/notifications",
      secondaryLabel: "调整提醒",
    },
    workspace: {
      key: "workspace",
      eyebrow: "AI 工作台助手",
      title: "先把今天的顺序排出来",
      description: "我会结合你自己的问题、报名和申请，把事情排得更容易下手。",
      prompt: "根据我的工作台内容，帮我排一下今天先做什么。",
      promptAlt: "如果我现在只有半小时，最适合先处理哪几件事？",
      primaryHref: "/me",
      primaryLabel: "查看工作台",
      secondaryHref: "/ai",
      secondaryLabel: "继续对话",
    },
    admin: {
      key: "admin",
      eyebrow: "AI 管理助手",
      title: "先看最近需要留意的内容",
      description: "我会先把处理记录和近期变化收起来，方便你快速判断。",
      prompt: "根据当前管理台数据，帮我整理一份简短的风险摘要。",
      promptAlt: "从最近的处理记录里，帮我看看哪些内容值得继续留意。",
      primaryHref: "/admin",
      primaryLabel: "进入管理台",
      secondaryHref: "/ai",
      secondaryLabel: "生成摘要",
    },
    auth: {
      key: "auth",
      eyebrow: "AI 上手助手",
      title: "先把账号接起来",
      description: "登录或注册后，通知、工作台和个人记录都会跟着连上。",
      prompt: "登录后我最适合先看哪几个入口？",
      promptAlt: "如果我是第一次来，应该按什么顺序开始用？",
      primaryHref: "/login?callbackUrl=/",
      primaryLabel: "前往登录",
      secondaryHref: "/register?callbackUrl=/",
      secondaryLabel: "邮箱注册",
    },
    ai: {
      key: "ai",
      eyebrow: "AI 助手",
      title: "把问题丢给我，我帮你先理一遍",
      description: "无论你想看热点、写内容还是安排待办，都可以直接从这里开始。",
      prompt: "基于当前站内内容，帮我整理一份简短的今日建议。",
      promptAlt: "从问答、活动、搭子、地图和通知里，各给我一条现在最值得做的事。",
      primaryHref: "/ai",
      primaryLabel: "继续对话",
      secondaryHref: "/",
      secondaryLabel: "回到首页",
    },
  };

  return configs[focus];
}

function getFocusSignals(focus: ButlerFocusKey, data: DashboardDigest | null): ButlerSignal[] {
  const totalTodo = data?.todo
    ? data.todo.unansweredMyQuestions +
      data.todo.upcomingMyRegistrations +
      data.todo.pendingReceivedApplications +
      data.todo.pendingMyApplications
    : 0;
  const hotTag = data?.community.hotTags[0]?.name ?? "还没有明显热点";
  const latestActivity = data?.latest.activities[0]?.title ?? "还没有新活动";
  const latestPartnerType = data?.latest.partnerPosts[0]?.type.name ?? "还没有新类型";
  const latestPlace = data?.latest.mapPlaces[0]?.title ?? "还没有新地点";

  if (focus === "questions") {
    return [
      { label: "问题数", value: data?.metrics.questionCount ?? 0, note: "现在能继续参与的问题。" },
      { label: "待回复", value: data?.todo?.unansweredMyQuestions ?? 0, note: "还在等回应的问题。" },
      { label: "热门标签", value: hotTag, note: "现在讨论得最多的话题。" },
    ];
  }

  if (focus === "activities") {
    return [
      { label: "活动数", value: data?.metrics.activityCount ?? 0, note: "当前可见的活动总量。" },
      { label: "我的报名", value: data?.todo?.upcomingMyRegistrations ?? 0, note: "你已经报上的活动。" },
      { label: "最近活动", value: latestActivity, note: "最新一场活动。" },
    ];
  }

  if (focus === "partners") {
    return [
      { label: "需求数", value: data?.metrics.partnerPostCount ?? 0, note: "现在还能申请的需求。" },
      { label: "待处理", value: data?.todo?.pendingReceivedApplications ?? 0, note: "还没处理完的申请。" },
      { label: "最近类型", value: latestPartnerType, note: "最新一条需求所属类型。" },
    ];
  }

  if (focus === "map") {
    return [
      { label: "地点数", value: data?.metrics.mapPlaceCount ?? 0, note: "当前可见的地点数量。" },
      { label: "最近地点", value: latestPlace, note: "最新补充的一处地点。" },
      { label: "最近更新", value: data?.community.recentEvents.length ?? 0, note: "最近发生的站内动作。" },
    ];
  }

  if (focus === "notifications") {
    return [
      { label: "待办数", value: totalTodo, note: "和你相关的事会先堆到这里。" },
      { label: "最近提醒", value: data?.community.recentEvents.length ?? 0, note: "最近产生的更新。" },
      { label: "AI 状态", value: "可用", note: "可以直接帮你整理提醒。" },
    ];
  }

  if (focus === "workspace") {
    return [
      { label: "个人待办", value: totalTodo, note: "你现在要处理的事。" },
      { label: "未答问题", value: data?.todo?.unansweredMyQuestions ?? 0, note: "还在等回复的问题。" },
      { label: "待看申请", value: data?.todo?.pendingReceivedApplications ?? 0, note: "还没处理完的申请。" },
    ];
  }

  if (focus === "admin") {
    return [
      { label: "处理记录", value: data?.community.moderation?.auditCount ?? 0, note: "当前可见的记录数。" },
      { label: "隐藏活动", value: data?.community.moderation?.hiddenActivities ?? 0, note: "现在处于隐藏状态的活动。" },
      {
        label: "删改内容",
        value: (data?.community.moderation?.deletedQuestions ?? 0) + (data?.community.moderation?.deletedAnswers ?? 0),
        note: "最近处理过的问题和回答。",
      },
    ];
  }

  if (focus === "auth") {
    return [
      { label: "可用入口", value: 5, note: "登录后可直接使用的主要页面。" },
      { label: "AI 助手", value: "已就绪", note: "登录后可以直接继续问。" },
      { label: "工作台", value: "等待开启", note: "登录后会自动出现。" },
    ];
  }

  if (focus === "ai") {
    return [
      { label: "问题", value: data?.metrics.questionCount ?? 0, note: "会作为回答参考。" },
      { label: "活动", value: data?.metrics.activityCount ?? 0, note: "会一起参与判断。" },
      { label: "搭子", value: data?.metrics.partnerPostCount ?? 0, note: "也会进入上下文。" },
    ];
  }

  return [
    {
      label: "内容总量",
      value:
        (data?.metrics.questionCount ?? 0) +
        (data?.metrics.answerCount ?? 0) +
        (data?.metrics.activityCount ?? 0) +
        (data?.metrics.partnerPostCount ?? 0) +
        (data?.metrics.mapPlaceCount ?? 0),
      note: "现在首页能看到的内容规模。",
    },
    { label: "个人待办", value: totalTodo, note: "登录后会自动汇总到这里。" },
    { label: "热门标签", value: hotTag, note: "今天讨论度最高的话题。" },
  ];
}

function buildPromptHref(focus: ButlerFocusKey, prompt: string) {
  return `/ai?focus=${encodeURIComponent(focus)}&prompt=${encodeURIComponent(prompt)}`;
}

export function AiButlerPanel({ viewer }: { viewer: Viewer }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [dashboard, setDashboard] = useState<DashboardDigest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;

    const load = async () => {
      try {
        const [nextStatus, nextDashboard] = await Promise.all([
          requestApi<AiStatus>("/api/ai/status"),
          requestApi<DashboardDigest>("/api/dashboard"),
        ]);

        if (disposed) {
          return;
        }

        setStatus(nextStatus);
        setDashboard(nextDashboard);
      } catch {
        if (disposed) {
          return;
        }

        setStatus(null);
        setDashboard(null);
      } finally {
        if (!disposed) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      disposed = true;
    };
  }, []);

  const focus = resolveFocus(pathname);
  const config = useMemo(() => getButlerConfig(focus), [focus]);
  const signals = useMemo(() => getFocusSignals(focus, dashboard), [dashboard, focus]);
  const activeViewer = dashboard?.viewer.isLoggedIn ?? Boolean(viewer);

  return (
    <section className="ai-butler-card">
      <div className="ai-butler-head">
        <div className="ai-butler-headline">
          <span className="ai-butler-eyebrow">{config.eyebrow}</span>
          <div className="dashboard-heading-with-icon">
            <Sparkle size={18} weight="fill" />
            <h3>{config.title}</h3>
          </div>
          <p>{config.description}</p>
        </div>
        <span className={status?.enabled ? "ai-butler-status ai-butler-status-online" : "ai-butler-status"}>
          <Bot size={14} strokeWidth={2.1} />
          {status?.enabled ? status.model : "等待接入"}
        </span>
      </div>

      <div className="ai-butler-signal-grid">
        {signals.map((item) => (
          <article key={item.label} className="ai-butler-signal-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <p>{item.note}</p>
          </article>
        ))}
      </div>

      <div className="ai-butler-note">
        {loading ? (
          <>
            <LoaderCircle size={14} className="spin" />
            <span>正在整理当前页面的内容...</span>
          </>
        ) : activeViewer ? (
          <>
            <CheckCircle2 size={14} strokeWidth={2.1} />
            <span>已结合你的当前账号和待办来给建议。</span>
          </>
        ) : (
          <>
            <Compass size={14} strokeWidth={2.1} />
            <span>现在先给你全站建议，登录后会再带上个人内容。</span>
          </>
        )}
      </div>

      <div className="ai-butler-prompt-list">
        <Link href={buildPromptHref(config.key, config.prompt)} className="ai-butler-prompt">
          <ChatCircleDots size={16} weight="fill" />
          <span>{config.prompt}</span>
        </Link>
        <Link href={buildPromptHref(config.key, config.promptAlt)} className="ai-butler-prompt">
          <MagicWand size={16} weight="fill" />
          <span>{config.promptAlt}</span>
        </Link>
      </div>

      <div className="ai-butler-actions">
        <Link href={config.primaryHref} className="ai-butler-link ai-butler-link-primary">
          <span>{config.primaryLabel}</span>
          <ArrowRight size={14} strokeWidth={2.1} />
        </Link>
        <Link href={config.secondaryHref} className="ai-butler-link">
          <span>{config.secondaryLabel}</span>
          <ArrowRight size={14} strokeWidth={2.1} />
        </Link>
      </div>
    </section>
  );
}
