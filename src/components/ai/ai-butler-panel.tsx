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
      title: "首页可问",
      description: "适合问最近更新、通知和待办。",
      prompt: "今天该看什么",
      promptAlt: "按最近更新列出三条要看的内容",
      primaryHref: "/",
      primaryLabel: "看首页",
      secondaryHref: "/questions/new",
      secondaryLabel: "发问题",
    },
    questions: {
      key: "questions",
      eyebrow: "AI 问答",
      title: "问答页可问",
      description: "适合查未回复问题、标签和新提问。",
      prompt: "哪些问题还没有回复",
      promptAlt: "按标签列出最近讨论多的问题",
      primaryHref: "/questions",
      primaryLabel: "看问答",
      secondaryHref: "/questions/new",
      secondaryLabel: "发问题",
    },
    activities: {
      key: "activities",
      eyebrow: "AI 活动",
      title: "活动页可问",
      description: "适合查报名、时间和地点。",
      prompt: "哪些活动还在报名",
      promptAlt: "列出这周开始且报名较多的活动",
      primaryHref: "/activities",
      primaryLabel: "看活动",
      secondaryHref: "/activities/new",
      secondaryLabel: "发活动",
    },
    partners: {
      key: "partners",
      eyebrow: "AI 搭子",
      title: "搭子页可问",
      description: "适合查申请、招募状态和人数。",
      prompt: "哪些帖子申请多还没处理完",
      promptAlt: "列出申请多、还没处理完的帖子",
      primaryHref: "/partners",
      primaryLabel: "看搭子",
      secondaryHref: "/partners/new",
      secondaryLabel: "发搭子",
    },
    map: {
      key: "map",
      eyebrow: "AI 地图",
      title: "地图页可问",
      description: "适合查新地点和说明不全的地点。",
      prompt: "哪些地点的说明还不够",
      promptAlt: "最近补了哪些新地点和评价",
      primaryHref: "/map",
      primaryLabel: "看地图",
      secondaryHref: "/ai",
      secondaryLabel: "继续问",
    },
    notifications: {
      key: "notifications",
      eyebrow: "AI 通知",
      title: "通知页可问",
      description: "适合整理未读消息和待办。",
      prompt: "最近哪些通知最要紧",
      promptAlt: "哪些消息可以晚点看",
      primaryHref: "/notifications",
      primaryLabel: "看通知",
      secondaryHref: "/settings/notifications",
      secondaryLabel: "改设置",
    },
    workspace: {
      key: "workspace",
      eyebrow: "AI 个人页",
      title: "我的页面可问",
      description: "适合看我的记录和今天要处理的事。",
      prompt: "今天先处理什么",
      promptAlt: "半小时内先做哪几件事",
      primaryHref: "/me",
      primaryLabel: "看我的页",
      secondaryHref: "/ai",
      secondaryLabel: "继续问",
    },
    admin: {
      key: "admin",
      eyebrow: "AI 管理台",
      title: "管理台可问",
      description: "适合查处理记录和隐藏内容。",
      prompt: "最近哪些内容需要查看",
      promptAlt: "最近哪些内容反复被处理",
      primaryHref: "/admin",
      primaryLabel: "进管理台",
      secondaryHref: "/ai",
      secondaryLabel: "生成摘要",
    },
    auth: {
      key: "auth",
      eyebrow: "AI 账号",
      title: "登录后看什么",
      description: "适合问常用入口和账号相关操作。",
      prompt: "登录后先去哪个入口",
      promptAlt: "第一次使用时该看哪些页面",
      primaryHref: "/login?callbackUrl=/",
      primaryLabel: "去登录",
      secondaryHref: "/register?callbackUrl=/",
      secondaryLabel: "去注册",
    },
    ai: {
      key: "ai",
      eyebrow: "AI 助手",
      title: "直接提问",
      description: "可问问题、活动、搭子、通知和待办。",
      prompt: "列出现在可以直接去做的三件事",
      promptAlt: "各找一条最近值得看的问题、活动和通知",
      primaryHref: "/ai",
      primaryLabel: "继续问",
      secondaryHref: "/",
      secondaryLabel: "回首页",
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
  const hotTag = data?.community.hotTags[0]?.name ?? "暂无标签";
  const latestActivity = data?.latest.activities[0]?.title ?? "暂无活动";
  const latestPartnerType = data?.latest.partnerPosts[0]?.type.name ?? "暂无类型";
  const latestPlace = data?.latest.mapPlaces[0]?.title ?? "暂无地点";

  if (focus === "questions") {
    return [
      { label: "问题数", value: data?.metrics.questionCount ?? 0, note: "本页可见的问题数。" },
      { label: "待回复", value: data?.todo?.unansweredMyQuestions ?? 0, note: "还没人回复的问题。" },
      { label: "常用标签", value: hotTag, note: "最近常出现的标签。" },
    ];
  }

  if (focus === "activities") {
    return [
      { label: "活动数", value: data?.metrics.activityCount ?? 0, note: "本页可见的活动数。" },
      { label: "我的报名", value: data?.todo?.upcomingMyRegistrations ?? 0, note: "你已经报上的活动。" },
      { label: "最近活动", value: latestActivity, note: "最近一场活动。" },
    ];
  }

  if (focus === "partners") {
    return [
      { label: "帖子数", value: data?.metrics.partnerPostCount ?? 0, note: "本页可见的帖子数。" },
      { label: "待处理", value: data?.todo?.pendingReceivedApplications ?? 0, note: "还没处理完的申请。" },
      { label: "最近类型", value: latestPartnerType, note: "最新帖子所属类型。" },
    ];
  }

  if (focus === "map") {
    return [
      { label: "地点数", value: data?.metrics.mapPlaceCount ?? 0, note: "本页可见的地点数。" },
      { label: "最近地点", value: latestPlace, note: "最近补充的一处地点。" },
      { label: "最近更新", value: data?.community.recentEvents.length ?? 0, note: "站内最近的变动数。" },
    ];
  }

  if (focus === "notifications") {
    return [
      { label: "待看消息", value: totalTodo, note: "和你有关的记录。" },
      { label: "最近提醒", value: data?.community.recentEvents.length ?? 0, note: "最近出现的更新。" },
      { label: "AI 状态", value: "可用", note: "现在可以直接整理通知。" },
    ];
  }

  if (focus === "workspace") {
    return [
      { label: "个人待办", value: totalTodo, note: "你现在要处理的事。" },
      { label: "未答问题", value: data?.todo?.unansweredMyQuestions ?? 0, note: "还在等回复的问题。" },
      { label: "待看申请", value: data?.todo?.pendingReceivedApplications ?? 0, note: "还没处理的申请。" },
    ];
  }

  if (focus === "admin") {
    return [
      { label: "处理记录", value: data?.community.moderation?.auditCount ?? 0, note: "本页可见的记录数。" },
      { label: "隐藏活动", value: data?.community.moderation?.hiddenActivities ?? 0, note: "目前处于隐藏状态的活动。" },
      {
        label: "删改内容",
        value: (data?.community.moderation?.deletedQuestions ?? 0) + (data?.community.moderation?.deletedAnswers ?? 0),
        note: "最近处理过的问题和回答。",
      },
    ];
  }

  if (focus === "auth") {
    return [
      { label: "常用页面", value: 5, note: "登录后最常去的几个页面。" },
      { label: "AI 助手", value: "已就绪", note: "登录后可以直接提问。" },
      { label: "个人页面", value: "待开启", note: "登录后会自动显示。" },
    ];
  }

  if (focus === "ai") {
    return [
      { label: "问题", value: data?.metrics.questionCount ?? 0, note: "回答时会参考这些内容。" },
      { label: "活动", value: data?.metrics.activityCount ?? 0, note: "活动信息也会一起参考。" },
      { label: "搭子", value: data?.metrics.partnerPostCount ?? 0, note: "本次回答也会纳入搭子内容。" },
    ];
  }

  return [
    {
      label: "内容数",
      value:
        (data?.metrics.questionCount ?? 0) +
        (data?.metrics.answerCount ?? 0) +
        (data?.metrics.activityCount ?? 0) +
        (data?.metrics.partnerPostCount ?? 0) +
        (data?.metrics.mapPlaceCount ?? 0),
      note: "首页能看到的内容总数。",
    },
    { label: "个人待办", value: totalTodo, note: "和你有关的事。" },
    { label: "常用标签", value: hotTag, note: "最近常出现的标签。" },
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
          {status?.enabled ? status.model : "未连接"}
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
            <span>正在读取页面内容...</span>
          </>
        ) : activeViewer ? (
          <>
            <CheckCircle2 size={14} strokeWidth={2.1} />
            <span>已带入你的通知和记录。</span>
          </>
        ) : (
          <>
            <Compass size={14} strokeWidth={2.1} />
            <span>未登录时按站内公开内容回答。</span>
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
