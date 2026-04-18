"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BellRing, Clock3, MapPin, RefreshCw, Search, Sparkles, UsersRound } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { BusinessInsightBoard } from "@/components/common/business-insight-board";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { ModuleHero } from "@/components/common/module-hero";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { campusMedia } from "@/constants/campus-media";

type PartnerType = {
  code: string;
  name: string;
};

type PartnerPost = {
  id: string;
  title: string;
  content: string;
  meetingPoint: string | null;
  scheduleText: string | null;
  contactNote: string | null;
  locationLabel: string;
  scheduleLabel: string;
  contactLabel: string;
  maxMembers: number | null;
  status: "OPEN" | "CLOSED";
  statusLabel: string;
  applicationCount: number;
  pendingCount: number;
  waitlistCount: number;
  acceptedCount: number;
  rejectedCount: number;
  withdrawnCount: number;
  isFull: boolean;
  myApplicationStatus: "PENDING" | "WAITLIST" | "ACCEPTED" | "REJECTED" | "WITHDRAWN" | null;
  type: {
    code: string;
    name: string;
  };
  owner: {
    name: string | null;
    email: string | null;
  };
};

type PartnerListResponse = {
  items: PartnerPost[];
  total: number;
  page: number;
  pageSize: number;
};

type ViewMode = "public" | "mine" | "applied";

function formatApplicationStatus(status: PartnerPost["myApplicationStatus"]) {
  if (status === "PENDING") {
    return "待处理";
  }
  if (status === "WAITLIST") {
    return "候补中";
  }
  if (status === "ACCEPTED") {
    return "已通过";
  }
  if (status === "REJECTED") {
    return "已拒绝";
  }
  if (status === "WITHDRAWN") {
    return "已撤回";
  }
  return "未申请";
}

function getViewModeLabel(viewMode: ViewMode) {
  if (viewMode === "mine") {
    return "我发布的";
  }
  if (viewMode === "applied") {
    return "我申请的";
  }
  return "公开招募";
}

function truncateText(value: string, length: number) {
  if (value.length <= length) {
    return value;
  }
  return `${value.slice(0, length).trim()}...`;
}

export function PartnerListPage() {
  const [types, setTypes] = useState<PartnerType[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("public");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PartnerListResponse | null>(null);
  const { feedback, showSuccess, showError, clearFeedback } = useFeedback();

  const load = useCallback(
    async (showRefreshNotice = false) => {
      setLoading(true);

      try {
        const query = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });

        if (typeFilter) {
          query.set("type", typeFilter);
        }

        if (viewMode === "mine") {
          query.set("mine", "true");
        } else if (viewMode === "applied") {
          query.set("applied", "true");
        }

        const result = await requestApi<PartnerListResponse>(`/api/partners?${query.toString()}`);
        setData(result);

        if (showRefreshNotice) {
          showSuccess("搭子列表已刷新。");
        }
      } catch (error) {
        showError((error as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, showError, showSuccess, typeFilter, viewMode],
  );

  useEffect(() => {
    requestApi<PartnerType[]>("/api/partners/types")
      .then(setTypes)
      .catch((error: Error) => showError(error.message));
  }, [showError]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const normalizedKeyword = keyword.trim().toLowerCase();

    if (!normalizedKeyword) {
      return source;
    }

    return source.filter((item) => {
      const owner = (item.owner.name ?? item.owner.email ?? "").toLowerCase();
      return (
        item.title.toLowerCase().includes(normalizedKeyword) ||
        item.content.toLowerCase().includes(normalizedKeyword) ||
        item.locationLabel.toLowerCase().includes(normalizedKeyword) ||
        item.scheduleLabel.toLowerCase().includes(normalizedKeyword) ||
        owner.includes(normalizedKeyword)
      );
    });
  }, [data?.items, keyword]);

  const partnerSignals = useMemo(() => {
    const visibleItems = filteredItems;
    const openCount = visibleItems.filter((item) => item.status === "OPEN").length;
    const closedCount = visibleItems.filter((item) => item.status === "CLOSED").length;
    const fullCount = visibleItems.filter((item) => item.isFull).length;
    const totalApplications = visibleItems.reduce((sum, item) => sum + item.applicationCount, 0);
    const pendingReceivedCount = visibleItems.reduce((sum, item) => sum + item.pendingCount, 0);
    const waitlistMineCount = visibleItems.filter((item) => item.myApplicationStatus === "WAITLIST").length;
    const pendingMineCount = visibleItems.filter((item) => item.myApplicationStatus === "PENDING").length;
    const acceptedMineCount = visibleItems.filter((item) => item.myApplicationStatus === "ACCEPTED").length;
    const typeMap = new Map<string, number>();

    for (const item of visibleItems) {
      typeMap.set(item.type.name, (typeMap.get(item.type.name) ?? 0) + 1);
    }

    const topType = [...typeMap.entries()].sort((left, right) => right[1] - left[1])[0] ?? null;
    const hottestPost = [...visibleItems].sort((left, right) => right.applicationCount - left.applicationCount)[0] ?? null;
    const pressurePost = [...visibleItems].sort((left, right) => right.pendingCount - left.pendingCount)[0] ?? null;

    return {
      openCount,
      closedCount,
      fullCount,
      totalApplications,
      pendingReceivedCount,
      waitlistMineCount,
      pendingMineCount,
      acceptedMineCount,
      topType,
      hottestPost,
      pressurePost,
    };
  }, [filteredItems]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <main className="page-panel">
      <ModuleHero
        eyebrow="搭子列表"
        title="最近的招募"
        description="类型、人数、申请状态和联系方式都写在帖子里。"
        artSrc={campusMedia.partnerListHero.imageSrc}
        artAlt={campusMedia.partnerListHero.imageAlt}
        chips={["招募类型", "申请状态", "人数", "时间安排"]}
        stats={[
          { label: "常见类型", value: "学习 / 互助 / 项目", note: "校园里最常见的几类需求。" },
          { label: "帖子信息", value: "人数和联系", note: "人数、地点和联系方式都能看到。" },
          { label: "申请状态", value: "待处理 / 候补 / 通过", note: "自己的申请进度会直接显示。" },
        ]}
        highlights={[
          { label: "查看范围", value: getViewModeLabel(viewMode) },
          { label: "页码", value: `${data?.page ?? page} / ${totalPages}` },
        ]}
        actions={
          <>
            <Link href="/partners/new" className="inline-link">
              <UsersRound size={16} strokeWidth={2.1} />
              发搭子
            </Link>
            <button className="secondary" type="button" onClick={() => void load(true)} disabled={loading}>
              <RefreshCw size={16} strokeWidth={2.1} />
              {loading ? "刷新中..." : "刷新列表"}
            </button>
          </>
        }
      />

      <BusinessInsightBoard
        eyebrow="搭子概况"
        title="申请和处理进度"
        description="申请多、还没处理完的帖子会排在前面。"
        metrics={[
          {
            label: "筛选结果",
            value: filteredItems.length,
            note: "符合筛选条件的帖子数。",
            tone: "primary",
          },
          {
            label: "招募中",
            value: partnerSignals.openCount,
            note: "现在还能继续申请。",
            tone: "sky",
          },
          {
            label: "待处理",
            value: partnerSignals.pendingReceivedCount,
            note: "还没处理完的申请。",
            tone: "accent",
          },
          {
            label: "我的申请",
            value: partnerSignals.pendingMineCount + partnerSignals.waitlistMineCount + partnerSignals.acceptedMineCount,
            note: "你还在跟进的申请。",
            tone: "neutral",
          },
        ]}
        breakdownTitle="帖子状态"
        breakdown={[
          {
            label: "招募中",
            value: partnerSignals.openCount,
            note: "还在收申请。",
            tone: "primary",
          },
          {
            label: "已关闭",
            value: partnerSignals.closedCount,
            note: "不再接收新申请。",
            tone: "neutral",
          },
          {
            label: "已满员",
            value: partnerSignals.fullCount,
            note: "名额已经满了。",
            tone: "accent",
          },
          {
            label: "候补中",
            value: partnerSignals.waitlistMineCount,
            note: "你还在等结果的申请。",
            tone: "sky",
          },
        ]}
        highlightsTitle="最近几项"
        highlights={[
          {
            label: "申请最多",
            value: partnerSignals.hottestPost?.title ?? "还没有明显的热门帖",
            note: partnerSignals.hottestPost
              ? `已收到 ${partnerSignals.hottestPost.applicationCount} 份申请`
              : "等新的招募出现。",
            href: partnerSignals.hottestPost ? `/partners/${partnerSignals.hottestPost.id}` : undefined,
          },
          {
            label: "待处理最多",
            value: partnerSignals.pressurePost?.title ?? "暂时没有积压",
            note: partnerSignals.pressurePost
              ? `还有 ${partnerSignals.pressurePost.pendingCount} 份申请没处理`
              : "目前没有堆着没处理的申请。",
            href: partnerSignals.pressurePost ? `/partners/${partnerSignals.pressurePost.id}` : undefined,
          },
          {
            label: "常见类型",
            value: partnerSignals.topType ? partnerSignals.topType[0] : "还没有明显集中类型",
            note: partnerSignals.topType ? `本页共有 ${partnerSignals.topType[1]} 条` : "切换类型后会更直观。",
          },
          {
            label: "我的申请",
            value: `${partnerSignals.pendingMineCount} 待处理 / ${partnerSignals.waitlistMineCount} 候补 / ${partnerSignals.acceptedMineCount} 通过`,
            note: "状态变化会写在帖子卡片上。",
          },
        ]}
      />

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="module-surface">
        <div className="section-head">
          <div>
            <h2>筛选帖子</h2>
            <p className="meta">按范围、类型和关键词筛选。</p>
          </div>
        </div>

        <div className="module-stat-ribbon">
          <article className="module-stat-card">
            <span>筛选结果</span>
            <strong>{filteredItems.length}</strong>
            <p>符合条件的帖子数。</p>
          </article>
          <article className="module-stat-card">
            <span>申请总数</span>
            <strong>{partnerSignals.totalApplications}</strong>
            <p>本页累计申请数。</p>
          </article>
          <article className="module-stat-card">
            <span>已满员</span>
            <strong>{partnerSignals.fullCount}</strong>
            <p>这些帖子已经没有空位。</p>
          </article>
        </div>

        <div className="chip-group">
          {(["public", "mine", "applied"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={viewMode === mode ? "chip-button chip-button-active" : "chip-button"}
              onClick={() => {
                clearFeedback();
                setPage(1);
                setViewMode(mode);
              }}
            >
              {getViewModeLabel(mode)}
            </button>
          ))}
        </div>

        <div className="module-filter-grid">
          <label className="filter-field">
            <span>搭子类型</span>
            <select
              value={typeFilter}
              onChange={(event) => {
                clearFeedback();
                setPage(1);
                setTypeFilter(event.target.value);
              }}
            >
              <option value="">全部类型</option>
              {types.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>关键词</span>
            <div className="filter-input-wrap">
              <Search size={16} strokeWidth={2.1} />
              <input
                placeholder="按标题、地点、时间或发布者搜索"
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
              id="partnerPageSize"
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
      </section>

      {loading && !data ? (
        <StatePanel variant="loading" title="正在加载搭子帖子" description="列表马上就好。" />
      ) : null}

      <section className="collection-grid">
        {filteredItems.map((item) => (
          <article key={item.id} className="collection-card">
            <div className="collection-card-head">
              <div className="collection-card-title-group">
                <span className="type-badge type-badge-partner">
                  <UsersRound size={14} strokeWidth={2.1} />
                  {item.type.name}
                </span>
                <Link href={`/partners/${item.id}`} className="collection-card-title-link">
                  <strong>{item.title}</strong>
                </Link>
              </div>
              <span className="collection-badge">{item.statusLabel}</span>
            </div>

            <p className="collection-card-excerpt">{truncateText(item.content, 180)}</p>

            <div className="collection-meta-row">
              <span className="collection-meta-pill">
                <MapPin size={14} strokeWidth={2.1} />
                {item.locationLabel}
              </span>
              <span className="collection-meta-pill">
                <Clock3 size={14} strokeWidth={2.1} />
                {item.scheduleLabel}
              </span>
              <span className="collection-meta-pill">
                <BellRing size={14} strokeWidth={2.1} />
                {item.maxMembers ? `已接纳 ${item.acceptedCount}/${item.maxMembers}` : `已接纳 ${item.acceptedCount}`}
              </span>
            </div>

            <div className="collection-meta-row">
              <span className="collection-meta-pill">发布者：{item.owner.name ?? item.owner.email ?? "匿名用户"}</span>
              <span className="collection-meta-pill">联系方式：{item.contactLabel}</span>
              <span className="collection-meta-pill">
                <Sparkles size={14} strokeWidth={2.1} />
                我的申请：{formatApplicationStatus(item.myApplicationStatus)}
              </span>
            </div>

            <div className="collection-meta-row">
              <span className="collection-meta-pill">待处理 {item.pendingCount}</span>
              <span className="collection-meta-pill">已通过 {item.acceptedCount}</span>
              <span className="collection-meta-pill">候补 {item.waitlistCount}</span>
              <span className="collection-meta-pill">已拒绝 {item.rejectedCount}</span>
              {item.withdrawnCount > 0 ? <span className="collection-meta-pill">已撤回 {item.withdrawnCount}</span> : null}
            </div>

            <div className="collection-card-actions">
              <Link href={`/partners/${item.id}`} className="inline-link">
                查看详情
              </Link>
            </div>
          </article>
        ))}
      </section>

      {!loading && data && data.items.length === 0 ? (
        <StatePanel
          variant="empty"
          title="还没有搭子帖子"
          description="发出第一条招募后，这里就会显示出来。"
          actionLabel="发搭子"
          actionHref="/partners/new"
        />
      ) : null}

      {!loading && data && data.items.length > 0 && filteredItems.length === 0 ? (
        <StatePanel
          variant="empty"
          title="没有找到符合条件的帖子"
          description="换个范围、类型或关键词试试。"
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
