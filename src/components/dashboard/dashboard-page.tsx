"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  BookOpenText,
  Bot,
  CalendarRange,
  ClipboardList,
  Flame,
  MapPinned,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { CommunityBriefCard } from "@/components/ai/community-brief-card";
import { formatDate, requestApi } from "@/components/common/api";
import { BusinessInsightBoard } from "@/components/common/business-insight-board";
import { CampusShowcaseCarousel } from "@/components/common/campus-showcase-carousel";
import { StatePanel } from "@/components/common/state-panel";

type DashboardResponse = {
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
  latest: {
    questions: Array<{
      id: string;
      title: string;
      createdAt: string;
      answerCount: number;
      author: {
        name: string | null;
        email: string | null;
      };
    }>;
    activities: Array<{
      id: string;
      title: string;
      startAt: string;
      endAt: string;
      location: string;
      registeredCount: number;
    }>;
    partnerPosts: Array<{
      id: string;
      title: string;
      status: "OPEN" | "CLOSED";
      createdAt: string;
      type: {
        name: string;
      };
    }>;
    mapPlaces: Array<{
      id: string;
      title: string;
      locationType: "MAP_POINT" | "CANTEEN_WINDOW";
      locationLabel: string;
      createdAt: string;
      category: {
        name: string;
      };
    }>;
  };
  community: {
    hotTags: Array<{
      id: string;
      name: string;
      slug: string;
      questionCount: number;
    }>;
    activeUsers: Array<{
      id: string;
      name: string | null;
      email: string | null;
      score: number;
    }>;
    recentEvents: Array<{
      id: string;
      type: string;
      title: string;
      description: string;
      href: string;
      createdAt: string;
    }>;
    moderation: {
      deletedQuestions: number;
      deletedAnswers: number;
      hiddenActivities: number;
      auditCount: number;
    } | null;
  };
  todo: {
    unansweredMyQuestions: number;
    upcomingMyRegistrations: number;
    pendingReceivedApplications: number;
    pendingMyApplications: number;
  } | null;
};

function formatPartnerStatus(status: "OPEN" | "CLOSED") {
  return status === "OPEN" ? "招募中" : "已关闭";
}

function formatLocationLabel(item: DashboardResponse["latest"]["mapPlaces"][number]) {
  const typeLabel = item.locationType === "CANTEEN_WINDOW" ? "食堂窗口" : "地图点位";
  return `${item.locationLabel} · ${typeLabel}`;
}

function getEventTone(type: string) {
  if (type === "QUESTION") {
    return "question";
  }
  if (type === "ACTIVITY") {
    return "activity";
  }
  if (type === "PARTNER") {
    return "partner";
  }
  if (type === "MAP") {
    return "map";
  }
  return "system";
}

function getRoleLabel(role: string | null) {
  return role === "ADMIN" ? "管理员" : "普通用户";
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<DashboardResponse>("/api/dashboard");
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const todoCards = useMemo(() => {
    if (!data?.viewer.isLoggedIn || !data.todo) {
      return [];
    }

    return [
      {
        title: "待回复问题",
        value: data.todo.unansweredMyQuestions,
        hint: "看看哪些还没回。",
        href: "/me",
      },
      {
        title: "未结束活动",
        value: data.todo.upcomingMyRegistrations,
        hint: "确认时间和地点。",
        href: "/activities",
      },
      {
        title: "收到的申请",
        value: data.todo.pendingReceivedApplications,
        hint: "看看谁来申请。",
        href: "/partners",
      },
      {
        title: "发出的申请",
        value: data.todo.pendingMyApplications,
        hint: "看看有没有结果。",
        href: "/me",
      },
    ];
  }, [data]);

  const metricCards = useMemo(
    () =>
      data
        ? [
            { title: "问题", value: data.metrics.questionCount, href: "/questions", icon: MessageSquareText },
            { title: "回答", value: data.metrics.answerCount, href: "/questions", icon: BookOpenText },
            { title: "活动", value: data.metrics.activityCount, href: "/activities", icon: CalendarRange },
            { title: "搭子", value: data.metrics.partnerPostCount, href: "/partners", icon: UsersRound },
            { title: "地图", value: data.metrics.mapPlaceCount, href: "/map", icon: MapPinned },
          ]
        : [],
    [data],
  );

  const primaryActions = useMemo(() => {
    if (!data) {
      return [];
    }

    if (!data.viewer.isLoggedIn) {
      return [
        { href: "/login?callbackUrl=/", label: "去登录" },
        { href: "/ai", label: "问问 AI" },
        { href: "/questions/new", label: "发问题" },
      ];
    }

    return [
      { href: "/me", label: "我的页面" },
      { href: "/notifications", label: "看通知" },
      { href: "/ai", label: "问问 AI" },
    ];
  }, [data]);

  const spotlight = useMemo(() => {
    if (!data) {
      return [];
    }

    return [
      {
        title: data.viewer.isLoggedIn ? "账号身份" : "登录状态",
        value: data.viewer.isLoggedIn ? data.viewer.name ?? "已登录用户" : "游客模式",
        meta: data.viewer.isLoggedIn ? getRoleLabel(data.viewer.role) : "登录后可看自己的记录",
      },
      {
        title: "AI 状态",
        value: "DeepSeek",
        meta: "可用中",
      },
      {
        title: "问答总数",
        value: `${data.metrics.questionCount + data.metrics.answerCount}`,
        meta: "问题和回答的总数",
      },
    ];
  }, [data]);

  const moduleSnapshots = useMemo(() => {
    if (!data) {
      return [];
    }

    return [
      {
        title: "问答",
        href: "/questions",
        headline: data.latest.questions[0]?.title ?? "暂无问题",
        meta: data.latest.questions[0] ? `回复 ${data.latest.questions[0].answerCount} 条` : "等下一条新问题。",
      },
      {
        title: "活动",
        href: "/activities",
        headline: data.latest.activities[0]?.title ?? "暂无活动",
        meta: data.latest.activities[0]
          ? `${data.latest.activities[0].location} | 报名 ${data.latest.activities[0].registeredCount}`
          : "等下一场活动。",
      },
      {
        title: "搭子",
        href: "/partners",
        headline: data.latest.partnerPosts[0]?.title ?? "暂无招募",
        meta: data.latest.partnerPosts[0]
          ? `${data.latest.partnerPosts[0].type.name} | ${formatPartnerStatus(data.latest.partnerPosts[0].status)}`
          : "等下一条招募。",
      },
      {
        title: "地图",
        href: "/map",
        headline: data.latest.mapPlaces[0]?.title ?? "暂无地点",
        meta: data.latest.mapPlaces[0]
          ? `${data.latest.mapPlaces[0].category.name} | ${formatLocationLabel(data.latest.mapPlaces[0])}`
          : "等下一处地点。",
      },
    ];
  }, [data]);

  const dashboardSignals = useMemo(() => {
    const totalContent = data
      ? data.metrics.questionCount +
        data.metrics.answerCount +
        data.metrics.activityCount +
        data.metrics.partnerPostCount +
        data.metrics.mapPlaceCount
      : 0;
    const todoPressure = data?.todo
      ? data.todo.unansweredMyQuestions +
        data.todo.upcomingMyRegistrations +
        data.todo.pendingReceivedApplications +
        data.todo.pendingMyApplications
      : 0;

    return {
      totalContent,
      todoPressure,
      breakdown: data
        ? [
            { label: "问题", value: data.metrics.questionCount, note: "最近有人在问。", tone: "primary" as const },
            { label: "活动", value: data.metrics.activityCount, note: "最近还能报名的活动。", tone: "accent" as const },
            { label: "搭子", value: data.metrics.partnerPostCount, note: "最近还在招人的帖子。", tone: "sky" as const },
            { label: "地图", value: data.metrics.mapPlaceCount, note: "最近补充的地点。", tone: "neutral" as const },
          ]
        : [],
      highlights: data
        ? [
            {
              label: "最新问题",
              value: data.latest.questions[0]?.title ?? "暂无新问题",
              note: data.latest.questions[0]
                ? `${data.latest.questions[0].answerCount} 条回复 · ${formatDate(data.latest.questions[0].createdAt)}`
                : "暂时还没有新问题。",
              href: data.latest.questions[0] ? `/questions/${data.latest.questions[0].id}` : undefined,
            },
            {
              label: "最近活动",
              value: data.latest.activities[0]?.title ?? "暂无新活动",
              note: data.latest.activities[0]
                ? `${data.latest.activities[0].location} · 报名 ${data.latest.activities[0].registeredCount} 人`
                : "暂时还没有新活动。",
              href: "/activities",
            },
            {
              label: "常用标签",
              value: data.community.hotTags[0]?.name ?? "暂无标签",
              note: data.community.hotTags[0]
                ? `${data.community.hotTags[0].questionCount} 条问题`
                : "还没有明显的常用标签。",
              href: data.community.hotTags[0] ? `/questions?tag=${data.community.hotTags[0].slug}` : undefined,
            },
            {
              label: "活跃用户",
              value: data.community.activeUsers[0]?.name ?? data.community.activeUsers[0]?.email ?? "暂无用户",
              note: data.community.activeUsers[0] ? `活跃值 ${data.community.activeUsers[0].score}` : "最近还没有明显变化。",
            },
          ]
        : [],
    };
  }, [data]);

  return (
    <main className="page-panel dashboard-page dashboard-page-short">
      <CampusShowcaseCarousel />

      {data ? (
        <BusinessInsightBoard
          eyebrow="首页"
          title="最近更新和我的待办"
          description="这里会放最近更新和待办。"
          metrics={[
            {
              label: "内容总数",
              value: dashboardSignals.totalContent,
              note: "现在能看到的内容总数。",
              tone: "primary",
            },
            {
              label: "我的待办",
              value: dashboardSignals.todoPressure,
              note: data.viewer.isLoggedIn ? "和你有关的记录。" : "登录后显示你的记录。",
              tone: "accent",
            },
            {
              label: "最近更新",
              value: data.community.recentEvents.length,
              note: "最近发生的变化。",
              tone: "sky",
            },
            {
              label: "回答数",
              value: data.metrics.answerCount,
              note: "现在已有的回答数。",
              tone: "neutral",
            },
          ]}
          breakdownTitle="分类统计"
          breakdown={dashboardSignals.breakdown}
          highlightsTitle="最近几项"
          highlights={dashboardSignals.highlights}
        />
      ) : null}

      <section className="dashboard-short-hero">
        <div className="dashboard-short-main">
          <div className="dashboard-short-head">
            <div className="list">
              <span className="hero-kicker">首页</span>
              <h1 className="page-title">最近有哪些新内容</h1>
              <p className="page-subtitle">这里会显示问题、活动、通知和待办。</p>
            </div>
            <div className="row">
              {primaryActions.map((item) => (
                <Link key={item.href} href={item.href} className="inline-link">
                  {item.label}
                </Link>
              ))}
              <button className="secondary" type="button" onClick={() => void load()} disabled={loading}>
                {loading ? "刷新中..." : "刷新"}
              </button>
            </div>
          </div>

          {loading && !data && <StatePanel variant="loading" title="正在加载首页" description="马上就好。" />}

          {!loading && !data && error && (
            <StatePanel
              variant="error"
              title="首页数据加载失败"
              description={error}
              actions={
                <button className="secondary" type="button" onClick={() => void load()}>
                  重新加载
                </button>
              }
            />
          )}

          {data && (
            <>
              {data.viewer.isLoggedIn ? (
                <div className="dashboard-compact-grid">
                  {todoCards.map((item) => (
                    <Link key={item.title} href={item.href} className="dashboard-mini-stat dashboard-mini-stat-strong">
                      <span className="meta">{item.title}</span>
                      <strong>{item.value}</strong>
                      <span>{item.hint}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <StatePanel
                  variant="empty"
                  title="登录后可看个人记录"
                  description="登录后这里会显示你的待办。"
                  actionLabel="去登录"
                  actionHref="/login?callbackUrl=/"
                />
              )}

              <div className="dashboard-compact-grid dashboard-compact-grid-metrics">
                {metricCards.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.title} href={item.href} className="dashboard-mini-stat">
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="meta">{item.title}</span>
                        <Icon size={16} strokeWidth={2.1} />
                      </div>
                      <strong>{item.value}</strong>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {data && (
          <aside className="dashboard-short-side">
            <article className="card dashboard-stack-card">
              <div className="section-head section-head-compact">
                <div className="dashboard-heading-with-icon">
                  <ClipboardList size={18} strokeWidth={2.1} />
                  <h3>现在看到什么</h3>
                </div>
                <span className="type-badge type-badge-system">首页</span>
              </div>
              <div className="dashboard-focus-list">
                {spotlight.map((item) => (
                  <div key={item.title} className="dashboard-focus-item">
                    <div className="dashboard-focus-copy">
                      <span className="meta">{item.title}</span>
                      <strong>{item.value}</strong>
                      <p>{item.meta}</p>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="card dashboard-stack-card">
              <div className="section-head section-head-compact">
                <div className="dashboard-heading-with-icon">
                  <Sparkles size={18} strokeWidth={2.1} />
                  <h3>AI 助手</h3>
                </div>
                <Link href="/ai">进入</Link>
              </div>
              <div className="dashboard-mini-list">
                <Link href="/ai" className="dashboard-mini-link">
                  <Bot size={16} strokeWidth={2.1} />
                  <span>问问现在看哪条</span>
                </Link>
                <Link href="/notifications" className="dashboard-mini-link">
                  <BellRing size={16} strokeWidth={2.1} />
                  <span>整理最近通知</span>
                </Link>
                <Link href="/questions" className="dashboard-mini-link">
                  <MessageSquareText size={16} strokeWidth={2.1} />
                  <span>看看哪些问题还没回</span>
                </Link>
              </div>
            </article>
          </aside>
        )}
      </section>

      {data && (
        <section className="dashboard-short-grid">
          <article className="card dashboard-stack-card">
            <div className="section-head section-head-compact">
              <div className="dashboard-heading-with-icon">
                <Flame size={18} strokeWidth={2.1} />
                <h3>最近更新</h3>
              </div>
              <span className="meta">最近 6 条</span>
            </div>
            <div className="dashboard-mini-list">
              {data.community.recentEvents.slice(0, 6).map((item) => (
                <Link key={item.id} href={item.href} className="dashboard-feed-item">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span className={`type-badge type-badge-${getEventTone(item.type)}`}>{item.type}</span>
                    <span className="meta">{formatDate(item.createdAt)}</span>
                  </div>
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </Link>
              ))}
            </div>
          </article>

          <div className="dashboard-side-stack">
            <CommunityBriefCard />

            <article className="card dashboard-stack-card">
              <div className="section-head section-head-compact">
                <div className="dashboard-heading-with-icon">
                  <ShieldCheck size={18} strokeWidth={2.1} />
                  <h3>标签和活跃用户</h3>
                </div>
                {data.viewer.role === "ADMIN" ? <Link href="/admin">管理台</Link> : null}
              </div>
              <div className="dashboard-tag-cloud">
                {data.community.hotTags.slice(0, 5).map((item) => (
                  <Link key={item.id} href={`/questions?tag=${item.slug}`} className="question-tag-chip">
                    <span>{item.name}</span>
                    <span className="question-tag-count">{item.questionCount}</span>
                  </Link>
                ))}
              </div>
              <div className="dashboard-mini-list">
                {data.community.activeUsers.slice(0, 3).map((item) => (
                  <div key={item.id} className="dashboard-ranking-item dashboard-ranking-item-compact">
                    <div className="dashboard-ranking-copy">
                      <strong>{item.name ?? item.email ?? "匿名用户"}</strong>
                      <p className="meta">活跃值 {item.score}</p>
                    </div>
                  </div>
                ))}
              </div>
              {data.community.moderation ? (
                <div className="dashboard-compact-grid dashboard-compact-grid-3">
                  <div className="dashboard-mini-stat">
                    <span className="meta">删问题</span>
                    <strong>{data.community.moderation.deletedQuestions}</strong>
                  </div>
                  <div className="dashboard-mini-stat">
                    <span className="meta">删回答</span>
                    <strong>{data.community.moderation.deletedAnswers}</strong>
                  </div>
                  <div className="dashboard-mini-stat">
                    <span className="meta">隐藏活动</span>
                    <strong>{data.community.moderation.hiddenActivities}</strong>
                  </div>
                </div>
              ) : null}
            </article>
          </div>
        </section>
      )}

      {data && (
        <section className="list page-section">
          <div className="section-head">
            <div>
              <h2>页面入口</h2>
              <p className="meta">各页最近一条都列在下面。</p>
            </div>
          </div>
          <div className="dashboard-module-grid">
            {moduleSnapshots.map((item) => (
              <Link key={item.title} href={item.href} className="dashboard-module-card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="meta">{item.title}</span>
                  <ArrowRight size={16} strokeWidth={2.1} />
                </div>
                <strong>{item.headline}</strong>
                <p>{item.meta}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
