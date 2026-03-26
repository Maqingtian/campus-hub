"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CalendarRange, MapPin, RefreshCw, Search, Sparkles, Ticket } from "lucide-react";
import { formatDate, requestApi } from "@/components/common/api";
import { BusinessInsightBoard } from "@/components/common/business-insight-board";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { ModuleHero } from "@/components/common/module-hero";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { campusMedia } from "@/constants/campus-media";

type ActivityItem = {
  id: string;
  title: string;
  content: string;
  location: string;
  startAt: string;
  endAt: string;
  capacity: number | null;
  isHidden: boolean;
  registeredCount: number;
  myRegistrationStatus: "REGISTERED" | "CANCELED" | null;
};

type ActivityListResponse = {
  items: ActivityItem[];
  total: number;
  page: number;
  pageSize: number;
};

type ActivityTimeStatus = "UPCOMING" | "ONGOING" | "FINISHED";

function resolveActivityTimeStatus(startAt: string, endAt: string): ActivityTimeStatus {
  const now = Date.now();
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();

  if (now < start) {
    return "UPCOMING";
  }

  if (now <= end) {
    return "ONGOING";
  }

  return "FINISHED";
}

function formatActivityStatus(status: ActivityTimeStatus) {
  if (status === "UPCOMING") {
    return "未开始";
  }
  if (status === "ONGOING") {
    return "进行中";
  }
  return "已结束";
}

function truncateText(value: string, length: number) {
  if (value.length <= length) {
    return value;
  }
  return `${value.slice(0, length).trim()}...`;
}

export function ActivityListPage() {
  const [data, setData] = useState<ActivityListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ActivityTimeStatus>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const { feedback, showSuccess, showError, clearFeedback } = useFeedback();

  const load = useCallback(
    async (showRefreshNotice = false) => {
      setLoading(true);

      try {
        const result = await requestApi<ActivityListResponse>(`/api/activities?page=${page}&pageSize=${pageSize}`);
        setData(result);

        if (showRefreshNotice) {
          showSuccess("活动列表已刷新。");
        }
      } catch (error) {
        showError((error as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, showError, showSuccess],
  );

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const normalizedKeyword = keyword.trim().toLowerCase();

    return source.filter((item) => {
      const timeStatus = resolveActivityTimeStatus(item.startAt, item.endAt);
      const matchStatus = statusFilter === "ALL" ? true : timeStatus === statusFilter;
      const matchKeyword =
        normalizedKeyword.length === 0
          ? true
          : item.title.toLowerCase().includes(normalizedKeyword) ||
            item.content.toLowerCase().includes(normalizedKeyword) ||
            item.location.toLowerCase().includes(normalizedKeyword);

      return matchStatus && matchKeyword;
    });
  }, [data?.items, keyword, statusFilter]);

  const activitySignals = useMemo(() => {
    const visibleItems = filteredItems;
    const upcomingItems = visibleItems.filter((item) => resolveActivityTimeStatus(item.startAt, item.endAt) === "UPCOMING");
    const ongoingItems = visibleItems.filter((item) => resolveActivityTimeStatus(item.startAt, item.endAt) === "ONGOING");
    const finishedItems = visibleItems.filter((item) => resolveActivityTimeStatus(item.startAt, item.endAt) === "FINISHED");
    const myRegisteredCount = visibleItems.filter((item) => item.myRegistrationStatus === "REGISTERED").length;
    const nearFullCount = visibleItems.filter(
      (item) => item.capacity !== null && item.capacity > 0 && item.registeredCount / item.capacity >= 0.8,
    ).length;
    const hiddenCount = visibleItems.filter((item) => item.isHidden).length;
    const locationCount = new Set(visibleItems.map((item) => item.location)).size;
    const totalRegistrations = visibleItems.reduce((sum, item) => sum + item.registeredCount, 0);
    const busiestActivity =
      [...visibleItems].sort((left, right) => right.registeredCount - left.registeredCount)[0] ?? null;
    const nextUpcoming =
      [...upcomingItems].sort(
        (left, right) => new Date(left.startAt).getTime() - new Date(right.startAt).getTime(),
      )[0] ?? null;

    return {
      upcomingCount: upcomingItems.length,
      ongoingCount: ongoingItems.length,
      finishedCount: finishedItems.length,
      myRegisteredCount,
      nearFullCount,
      hiddenCount,
      locationCount,
      totalRegistrations,
      busiestActivity,
      nextUpcoming,
    };
  }, [filteredItems]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const onRegister = async (id: string) => {
    setProcessingId(id);
    clearFeedback();

    try {
      await requestApi(`/api/activities/${id}/registrations`, { method: "POST" });
      showSuccess("报名成功。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const onCancel = async (id: string) => {
    setProcessingId(id);
    clearFeedback();

    try {
      await requestApi(`/api/activities/${id}/registrations/me`, { method: "DELETE" });
      showSuccess("已取消报名。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <main className="page-panel">
      <ModuleHero
        eyebrow="活动广场"
        title="让每一场校园活动都更容易被看见"
        description="时间、地点、人数和报名状态，一眼就能看明白。"
        artSrc={campusMedia.activityListHero.imageSrc}
        artAlt={campusMedia.activityListHero.imageAlt}
        chips={["状态清晰", "报名直接", "容量可见", "安排更顺手"]}
        stats={[
          { label: "内容节奏", value: "发现到报名", note: "看见后就能立刻参加。" },
          { label: "状态区分", value: "未开始 / 进行中 / 已结束", note: "不用点进详情也能先判断。" },
          { label: "关注重点", value: "时间与人数", note: "先看合不合适，再决定去不去。" },
        ]}
        highlights={[
          { label: "当前状态", value: statusFilter === "ALL" ? "全部活动" : formatActivityStatus(statusFilter) },
          { label: "当前分页", value: `${data?.page ?? page} / ${totalPages}` },
        ]}
        actions={
          <>
            <Link href="/activities/new" className="inline-link">
              <Ticket size={16} strokeWidth={2.1} />
              发布活动
            </Link>
            <button className="secondary" type="button" onClick={() => void load(true)} disabled={loading}>
              <RefreshCw size={16} strokeWidth={2.1} />
              {loading ? "刷新中..." : "刷新列表"}
            </button>
          </>
        }
      />

      <BusinessInsightBoard
        eyebrow="活动概览"
        title="哪些活动更热，哪些更适合现在去"
        description="先看报名和时间，再决定下一场去哪里。"
        metrics={[
          {
            label: "当前活动",
            value: filteredItems.length,
            note: "当前筛选下能看到的活动。",
            tone: "primary",
          },
          {
            label: "进行中",
            value: activitySignals.ongoingCount,
            note: "现在就能参与的活动。",
            tone: "sky",
          },
          {
            label: "即将开始",
            value: activitySignals.upcomingCount,
            note: "接下来值得留意的活动。",
            tone: "accent",
          },
          {
            label: "我的报名",
            value: activitySignals.myRegisteredCount,
            note: "你已经报上的活动。",
            tone: "neutral",
          },
        ]}
        breakdownTitle="活动状态"
        breakdown={[
          {
            label: "未开始",
            value: activitySignals.upcomingCount,
            note: "还可以继续报名。",
            tone: "accent",
          },
          {
            label: "进行中",
            value: activitySignals.ongoingCount,
            note: "正在发生。",
            tone: "sky",
          },
          {
            label: "已结束",
            value: activitySignals.finishedCount,
            note: "已经结束。",
            tone: "neutral",
          },
          {
            label: "快满员",
            value: activitySignals.nearFullCount,
            note: "需要早点决定。",
            tone: "primary",
          },
        ]}
        highlightsTitle="值得先看"
        highlights={[
          {
            label: "报名最多",
            value: activitySignals.busiestActivity?.title ?? "还没有明显热点",
            note: activitySignals.busiestActivity
              ? `当前已有 ${activitySignals.busiestActivity.registeredCount} 人报名`
              : "可以先看最近开始的活动。",
          },
          {
            label: "最近开始",
            value: activitySignals.nextUpcoming?.title ?? "还没有即将开始的活动",
            note: activitySignals.nextUpcoming
              ? `开始时间：${formatDate(activitySignals.nextUpcoming.startAt)}`
              : "再等等新的安排。",
          },
          {
            label: "活动地点",
            value: `${activitySignals.locationCount} 处`,
            note: "当前活动分布的地点数。",
          },
          {
            label: "报名总量",
            value: `${activitySignals.totalRegistrations} 次`,
            note: `${activitySignals.hiddenCount} 条隐藏，${activitySignals.nearFullCount} 条快满员。`,
          },
        ]}
      />

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="module-surface">
        <div className="section-head">
          <div>
            <h2>筛选与浏览</h2>
            <p className="meta">先看状态和关键词，再决定报名哪一场。</p>
          </div>
        </div>

        <div className="module-stat-ribbon">
          <article className="module-stat-card">
            <span>活动总量</span>
            <strong>{data?.total ?? 0}</strong>
            <p>当前累计活动数。</p>
          </article>
          <article className="module-stat-card">
            <span>筛选结果</span>
            <strong>{filteredItems.length}</strong>
            <p>当前可见结果。</p>
          </article>
          <article className="module-stat-card">
            <span>快满员</span>
            <strong>{activitySignals.nearFullCount}</strong>
            <p>现在最适合早点决定的活动。</p>
          </article>
        </div>

        <div className="module-filter-grid">
          <label className="filter-field">
            <span>关键词</span>
            <div className="filter-input-wrap">
              <Search size={16} strokeWidth={2.1} />
              <input
                placeholder="按标题、内容或地点搜索"
                value={keyword}
                onChange={(event) => {
                  clearFeedback();
                  setKeyword(event.target.value);
                }}
              />
            </div>
          </label>
          <label className="filter-field">
            <span>每页条数</span>
            <select
              id="activityPageSize"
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
          {(["ALL", "UPCOMING", "ONGOING", "FINISHED"] as const).map((option) => (
            <button
              key={option}
              className={statusFilter === option ? "chip-button chip-button-active" : "chip-button"}
              type="button"
              onClick={() => {
                clearFeedback();
                setStatusFilter(option);
              }}
            >
              {option === "ALL" ? "全部" : formatActivityStatus(option)}
            </button>
          ))}
        </div>
      </section>

      {loading && !data ? (
        <StatePanel
          variant="loading"
          title="正在加载活动"
          description="正在同步活动列表。"
        />
      ) : null}

      <section className="collection-grid">
        {filteredItems.map((item) => {
          const status = resolveActivityTimeStatus(item.startAt, item.endAt);
          const capacityText =
            item.capacity === null ? `报名 ${item.registeredCount}` : `报名 ${item.registeredCount}/${item.capacity}`;

          return (
            <article key={item.id} className="collection-card">
              <div className="collection-card-head">
                <div className="collection-card-title-group">
                  <span className="type-badge type-badge-activity">
                    <CalendarRange size={14} strokeWidth={2.1} />
                    活动
                  </span>
                  <strong>{item.title}</strong>
                </div>
                <span className="collection-badge">{formatActivityStatus(status)}</span>
              </div>

              <p className="collection-card-excerpt">{truncateText(item.content, 180)}</p>

              <div className="collection-meta-row">
                <span className="collection-meta-pill">
                  <MapPin size={14} strokeWidth={2.1} />
                  {item.location}
                </span>
                <span className="collection-meta-pill">
                  <CalendarClock size={14} strokeWidth={2.1} />
                  {formatDate(item.startAt)} - {formatDate(item.endAt)}
                </span>
                <span className="collection-meta-pill">
                  <Sparkles size={14} strokeWidth={2.1} />
                  {capacityText}
                </span>
                {item.isHidden ? <span className="collection-meta-pill">当前处于隐藏状态</span> : null}
              </div>

              <div className="collection-card-actions">
                {item.myRegistrationStatus === "REGISTERED" ? (
                  <button className="secondary" onClick={() => onCancel(item.id)} disabled={processingId === item.id}>
                    {processingId === item.id ? "处理中..." : "取消报名"}
                  </button>
                ) : status === "FINISHED" ? (
                  <button className="secondary" disabled>
                    活动已结束
                  </button>
                ) : (
                  <button onClick={() => onRegister(item.id)} disabled={processingId === item.id}>
                    {processingId === item.id ? "处理中..." : "立即报名"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {!loading && data && data.items.length === 0 ? (
        <StatePanel
          variant="empty"
          title="这里还没有活动"
          description="发布第一场活动后，这里就会慢慢热起来。"
          actionLabel="去发布活动"
          actionHref="/activities/new"
        />
      ) : null}

      {!loading && data && data.items.length > 0 && filteredItems.length === 0 ? (
        <StatePanel
          variant="empty"
          title="没有找到符合条件的活动"
          description="换个状态、关键词，或者回到全部活动继续看。"
        />
      ) : null}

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
          第 {data?.page ?? page} 页 / 共 {totalPages} 页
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
