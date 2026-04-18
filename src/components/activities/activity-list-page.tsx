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
        eyebrow="活动列表"
        title="最近的活动"
        description="时间、地点和报名人数都写在列表里。"
        artSrc={campusMedia.activityListHero.imageSrc}
        artAlt={campusMedia.activityListHero.imageAlt}
        chips={["开始时间", "活动地点", "报名人数", "活动状态"]}
        stats={[
          { label: "卡片信息", value: "时间和地点", note: "出发前要看的信息都在这。" },
          { label: "报名人数", value: "人数可见", note: "报名多少人，卡片上直接写明。" },
          { label: "活动状态", value: "未开始 / 进行中 / 已结束", note: "现在是否还能参加，可以直接判断。" },
        ]}
        highlights={[
          { label: "筛选条件", value: statusFilter === "ALL" ? "全部活动" : formatActivityStatus(statusFilter) },
          { label: "页码", value: `${data?.page ?? page} / ${totalPages}` },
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
        eyebrow="活动概况"
        title="报名和开场时间"
        description="人数多、快开始的活动会排在前面。"
        metrics={[
          {
            label: "筛选结果",
            value: filteredItems.length,
            note: "符合筛选条件的活动数。",
            tone: "primary",
          },
          {
            label: "进行中",
            value: activitySignals.ongoingCount,
            note: "现在就能参加的活动。",
            tone: "sky",
          },
          {
            label: "未开始",
            value: activitySignals.upcomingCount,
            note: "接下来要开始的活动。",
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
            note: "还在报名期内的活动。",
            tone: "accent",
          },
          {
            label: "进行中",
            value: activitySignals.ongoingCount,
            note: "活动已经开始。",
            tone: "sky",
          },
          {
            label: "已结束",
            value: activitySignals.finishedCount,
            note: "活动已经结束。",
            tone: "neutral",
          },
          {
            label: "快满员",
            value: activitySignals.nearFullCount,
            note: "剩余名额不多。",
            tone: "primary",
          },
        ]}
        highlightsTitle="最近几项"
        highlights={[
          {
            label: "报名最多",
            value: activitySignals.busiestActivity?.title ?? "还没有活动",
            note: activitySignals.busiestActivity
              ? `已报名 ${activitySignals.busiestActivity.registeredCount} 人`
              : "等下一场活动出现。",
          },
          {
            label: "最近开始",
            value: activitySignals.nextUpcoming?.title ?? "还没有即将开始的活动",
            note: activitySignals.nextUpcoming
              ? `开始时间：${formatDate(activitySignals.nextUpcoming.startAt)}`
              : "等下一场活动安排。",
          },
          {
            label: "地点数",
            value: `${activitySignals.locationCount} 处`,
            note: "活动分布在这些地点。",
          },
          {
            label: "报名总数",
            value: `${activitySignals.totalRegistrations} 次`,
            note: `${activitySignals.hiddenCount} 条已隐藏，${activitySignals.nearFullCount} 条快满员。`,
          },
        ]}
      />

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="module-surface">
        <div className="section-head">
          <div>
            <h2>筛选活动</h2>
            <p className="meta">按关键词和状态缩小范围。</p>
          </div>
        </div>

        <div className="module-stat-ribbon">
          <article className="module-stat-card">
            <span>活动总数</span>
            <strong>{data?.total ?? 0}</strong>
            <p>全部活动数量。</p>
          </article>
          <article className="module-stat-card">
            <span>筛选结果</span>
            <strong>{filteredItems.length}</strong>
            <p>筛选后还能看到的活动。</p>
          </article>
          <article className="module-stat-card">
            <span>快满员</span>
            <strong>{activitySignals.nearFullCount}</strong>
            <p>这些活动剩余名额不多。</p>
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
        <StatePanel variant="loading" title="正在加载活动" description="列表马上就好。" />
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
                {item.isHidden ? <span className="collection-meta-pill">已隐藏</span> : null}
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
          title="还没有活动"
          description="发一场活动后，这里就会显示出来。"
          actionLabel="发布活动"
          actionHref="/activities/new"
        />
      ) : null}

      {!loading && data && data.items.length > 0 && filteredItems.length === 0 ? (
        <StatePanel
          variant="empty"
          title="没有找到符合条件的活动"
          description="换个关键词或状态试试。"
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
