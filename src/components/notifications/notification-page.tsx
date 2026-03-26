"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  CalendarRange,
  Compass,
  Filter,
  MessageSquareText,
  Search,
  UsersRound,
} from "lucide-react";
import { formatDate, requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { AiPresenceBanner } from "@/components/ai/ai-presence-banner";
import { NotificationDigestCard } from "@/components/ai/notification-digest-card";
import { NotificationSettingsPanel } from "@/components/settings/notification-settings-panel";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { SceneShowcase } from "@/components/common/scene-showcase";
import { campusMedia } from "@/constants/campus-media";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  content: string | null;
  link: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  actor: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  } | null;
};

type NotificationListResponse = {
  items: NotificationItem[];
  total: number;
  page: number;
  pageSize: number;
};

type NotificationGroup = "ALL" | "QUESTION" | "ACTIVITY" | "PARTNER" | "MAP" | "SYSTEM";

const notificationTypeMeta: Record<
  string,
  {
    label: string;
    group: NotificationGroup;
    tone: "question" | "activity" | "partner" | "map" | "system";
    icon: typeof MessageSquareText;
  }
> = {
  QUESTION_ANSWERED: {
    label: "问题收到回答",
    group: "QUESTION",
    tone: "question",
    icon: MessageSquareText,
  },
  ACTIVITY_REGISTERED: {
    label: "活动有新报名",
    group: "ACTIVITY",
    tone: "activity",
    icon: CalendarRange,
  },
  ACTIVITY_REGISTRATION_CANCELED: {
    label: "活动有人取消报名",
    group: "ACTIVITY",
    tone: "activity",
    icon: CalendarRange,
  },
  PARTNER_APPLICATION_RECEIVED: {
    label: "收到搭子申请",
    group: "PARTNER",
    tone: "partner",
    icon: UsersRound,
  },
  PARTNER_APPLICATION_REVIEWED: {
    label: "搭子申请结果",
    group: "PARTNER",
    tone: "partner",
    icon: UsersRound,
  },
  MAP_REVIEW_RECEIVED: {
    label: "地图地点有新评价",
    group: "MAP",
    tone: "map",
    icon: Compass,
  },
};

const groupOptions: Array<{ value: NotificationGroup; label: string }> = [
  { value: "ALL", label: "全部类型" },
  { value: "QUESTION", label: "问答" },
  { value: "ACTIVITY", label: "活动" },
  { value: "PARTNER", label: "搭子" },
  { value: "MAP", label: "地图" },
  { value: "SYSTEM", label: "系统" },
];

function getNotificationMeta(type: string) {
  return (
    notificationTypeMeta[type] ?? {
      label: type,
      group: "SYSTEM" as NotificationGroup,
      tone: "system" as const,
      icon: Bell,
    }
  );
}

export function NotificationPage() {
  const [data, setData] = useState<NotificationListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [groupFilter, setGroupFilter] = useState<NotificationGroup>("ALL");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const load = useCallback(
    async (showRefreshNotice = false) => {
      setLoading(true);

      try {
        const query = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });

        if (onlyUnread) {
          query.set("onlyUnread", "true");
        }

        const result = await requestApi<NotificationListResponse>(`/api/notifications?${query.toString()}`);
        setData(result);

        if (showRefreshNotice) {
          showSuccess("通知列表已刷新");
        }
      } catch (error) {
        showError((error as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [onlyUnread, page, pageSize, showError, showSuccess],
  );

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const normalizedKeyword = keyword.trim().toLowerCase();

    return source.filter((item) => {
      const meta = getNotificationMeta(item.type);
      const matchGroup = groupFilter === "ALL" ? true : meta.group === groupFilter;
      const matchKeyword =
        normalizedKeyword.length === 0
          ? true
          : item.title.toLowerCase().includes(normalizedKeyword) ||
            (item.content ?? "").toLowerCase().includes(normalizedKeyword) ||
            meta.label.toLowerCase().includes(normalizedKeyword);
      return matchGroup && matchKeyword;
    });
  }, [data?.items, groupFilter, keyword]);

  const unreadCount = useMemo(
    () => (data?.items ?? []).filter((item) => !item.isRead).length,
    [data?.items],
  );

  const summaryCards = useMemo(
    () => [
      {
        title: "本页通知",
        value: data?.items.length ?? 0,
        description: "当前分页加载到的通知数量。",
      },
      {
        title: "未读通知",
        value: unreadCount,
        description: "便于快速处理通知提醒和已读状态。",
      },
      {
        title: "当前筛选结果",
        value: filteredItems.length,
        description: "结合类型和关键词筛选后的可见结果。",
      },
    ],
    [data?.items.length, filteredItems.length, unreadCount],
  );

  const onMarkRead = async (id: string) => {
    setProcessingId(id);
    clearFeedback();

    try {
      await requestApi(`/api/notifications/${id}/read`, {
        method: "POST",
      });
      showSuccess("已标记为已读");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const onMarkAllRead = async () => {
    clearFeedback();

    try {
      const result = await requestApi<{ updatedCount: number }>("/api/notifications/read-all", {
        method: "POST",
      });
      showSuccess(`已标记 ${result.updatedCount} 条通知`);
      await load();
    } catch (error) {
      showError((error as Error).message);
    }
  };

  return (
    <main className="page-panel notification-page">
      <section className="hero-banner hero-banner-compact">
        <div className="hero-copy">
          <span className="hero-kicker">通知中枢</span>
          <h1 className="page-title">站内通知</h1>
          <p className="page-subtitle">
            把问答、活动、搭子和地图提醒收成一个更清晰的消息中心。
          </p>
        </div>
        <div className="hero-side-card">
          <div className="hero-side-head">
            <Bell size={18} strokeWidth={2.1} />
            <span>通知操作</span>
          </div>
          <div className="hero-action-grid">
            <Link href="/settings/notifications" className="hero-action-card">
              <BellRing size={18} strokeWidth={2.1} />
              <div>
                <strong>通知设置</strong>
                <p>前往独立页面管理邮件同步与分类订阅</p>
              </div>
            </Link>
            <button className="secondary" type="button" onClick={() => void load(true)} disabled={loading}>
              {loading ? "刷新中..." : "刷新通知"}
            </button>
            <button className="secondary" type="button" onClick={onMarkAllRead}>
              全部标记已读
            </button>
          </div>
        </div>
      </section>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <SceneShowcase
        eyebrow="消息总览"
        title="重要提醒先到位，次要消息不过载"
        description="你只需要关注真正需要处理的事，其他提醒保持克制但不遗漏。"
        imageSrc={campusMedia.notificationScene.imageSrc}
        imageAlt={campusMedia.notificationScene.imageAlt}
        chips={["未读优先", "批量已读", "分类筛选", "邮件同步"]}
        stats={[
          { label: "本页通知", value: data?.items.length ?? 0, note: "当前分页已加载的通知数量" },
          { label: "未读通知", value: unreadCount, note: "优先处理的提醒规模" },
          { label: "筛选结果", value: filteredItems.length, note: "结合类型与关键词后的当前可见结果" },
        ]}
      />

      <section className="dashboard-grid-two">
        <AiPresenceBanner
          title="AI 可以先帮你读一遍通知"
          description="如果不想逐条翻消息，可以先让 AI 帮你拎出重点。"
          bullets={["先看重要提醒", "顺手整理待办", "少一点来回翻找"]}
          actionHref="/ai"
          actionLabel="打开 AI 助手"
        />
        <NotificationDigestCard />
      </section>

      <NotificationSettingsPanel
        id="notification-preferences"
        title="通知设置"
        description="提醒订阅和邮件同步已经独立出去，你也可以直接在这里顺手调整。"
        action={
          <Link href="/settings/notifications" className="inline-link">
            打开独立设置页
          </Link>
        }
      />

      <section className="list page-section">
        <div className="section-head">
          <div>
            <h2>通知总览</h2>
            <p className="meta">先看有多少消息，再决定要不要继续筛一层。</p>
          </div>
        </div>
        <div className="stat-grid">
          {summaryCards.map((item) => (
            <article key={item.title} className="stat-card">
              <p className="meta">{item.title}</p>
              <strong>{item.value}</strong>
              <span>{item.description}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="list page-section">
        <div className="section-head">
          <div>
            <h2>筛选条件</h2>
            <p className="meta">按类型和关键词缩小范围，会更快找到想看的那条。</p>
          </div>
        </div>
        <div className="filter-grid">
          <label className="filter-field">
            <span>关键词</span>
            <div className="filter-input-wrap">
              <Search size={16} strokeWidth={2.1} />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="按标题、内容或类型搜索"
              />
            </div>
          </label>
          <label className="filter-field">
            <span>每页条数</span>
            <select
              value={String(pageSize)}
              onChange={(event) => {
                setPage(1);
                setPageSize(Number(event.target.value));
              }}
            >
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
        </div>
        <div className="chip-group">
          <span className="chip-label">
            <Filter size={14} strokeWidth={2.1} />
            类型筛选
          </span>
          {groupOptions.map((option) => (
            <button
              key={option.value}
              className={groupFilter === option.value ? "chip-button chip-button-active" : "chip-button"}
              type="button"
              onClick={() => setGroupFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
          <button
            className={onlyUnread ? "chip-button chip-button-active" : "chip-button"}
            type="button"
            onClick={() => {
              setPage(1);
              setOnlyUnread((value) => !value);
            }}
          >
            {onlyUnread ? "仅未读：开启" : "仅未读：关闭"}
          </button>
        </div>
      </section>

      <section className="list page-section">
        {loading && !data ? (
          <StatePanel
            variant="loading"
            title="正在加载通知数据"
            description="加载完成后可以继续筛选，也可以顺手标记已读。"
          />
        ) : (
          filteredItems.map((item) => {
            const meta = getNotificationMeta(item.type);
            const Icon = meta.icon;

            return (
              <article
                key={item.id}
                className={item.isRead ? "card notification-card" : "card notification-card notification-card-unread"}
              >
                <div className="section-head section-head-compact">
                  <div className="notification-card-title">
                    <span className={`type-badge type-badge-${meta.tone}`}>
                      <Icon size={14} strokeWidth={2.1} />
                      {meta.label}
                    </span>
                    <strong>{item.title}</strong>
                  </div>
                  <span className={item.isRead ? "meta" : "notification-unread-dot"}>{item.isRead ? "已读" : "未读"}</span>
                </div>
                {item.content && <p>{item.content}</p>}
                <p className="meta">
                  触发人：{item.actor?.name ?? item.actor?.email ?? "系统"} | 时间：{formatDate(item.createdAt)}
                </p>
                <div className="row">
                  {item.link && <Link href={item.link}>查看来源</Link>}
                  {!item.isRead && (
                    <button
                      className="secondary"
                      type="button"
                      onClick={() => onMarkRead(item.id)}
                      disabled={processingId === item.id}
                    >
                      {processingId === item.id ? "处理中..." : "标记已读"}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}

        {!loading && filteredItems.length === 0 && (
          <StatePanel
            variant="empty"
            title={data?.items.length ? "当前筛选条件下没有通知" : "当前暂无通知"}
            description={
              data?.items.length
                ? "可以尝试切换类型筛选、关闭仅未读或清空关键词。"
                : "当你收到回答、搭子申请、活动报名或地图评价时，会在这里集中提醒。"
            }
            actions={
              data?.items.length ? undefined : (
                <>
                  <Link href="/questions">去问答</Link>
                  <Link href="/partners">去搭子</Link>
                </>
              )
            }
          />
        )}
      </section>

      <section className="row" style={{ justifyContent: "space-between" }}>
        <button
          className="secondary"
          type="button"
          disabled={loading || page <= 1}
          onClick={() => setPage((value) => Math.max(1, value - 1))}
        >
          上一页
        </button>
        <p className="meta">
          第 {data?.page ?? page} 页 / 共 {data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1} 页
        </p>
        <button
          className="secondary"
          type="button"
          disabled={loading || !data || data.page * data.pageSize >= data.total}
          onClick={() => setPage((value) => value + 1)}
        >
          下一页
        </button>
      </section>
    </main>
  );
}
