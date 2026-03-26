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
        eyebrow="搭子匹配"
        title="把临时组队变成更顺手的校园协作"
        description="学习辅导、快递代取、项目协作和校园互助，都能在这里找到人。"
        artSrc={campusMedia.partnerListHero.imageSrc}
        artAlt={campusMedia.partnerListHero.imageAlt}
        chips={["公开招募", "申请状态清楚", "候补可见", "进度随时可查"]}
        stats={[
          { label: "常见方向", value: "学习 / 互助 / 共创", note: "贴近校园里的日常协作。" },
          { label: "查看方式", value: "招募到结果", note: "从发帖到申请都能接住。" },
          { label: "内容重点", value: "状态透明", note: "不用反复追问进度。" },
        ]}
        highlights={[
          { label: "当前视角", value: getViewModeLabel(viewMode) },
          { label: "当前分页", value: `${data?.page ?? page} / ${totalPages}` },
        ]}
        actions={
          <>
            <Link href="/partners/new" className="inline-link">
              <UsersRound size={16} strokeWidth={2.1} />
              发布搭子
            </Link>
            <button className="secondary" type="button" onClick={() => void load(true)} disabled={loading}>
              <RefreshCw size={16} strokeWidth={2.1} />
              {loading ? "刷新中..." : "刷新列表"}
            </button>
          </>
        }
      />

      <BusinessInsightBoard
        eyebrow="搭子概览"
        title="哪些需求更热，哪些申请更该先处理"
        description="你可以先看招募热度，再看自己的进度和正在堆积的申请。"
        metrics={[
          {
            label: "当前需求",
            value: filteredItems.length,
            note: "当前筛选下能看到的需求。",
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
            label: "我的有效申请",
            value: partnerSignals.pendingMineCount + partnerSignals.waitlistMineCount + partnerSignals.acceptedMineCount,
            note: "你还在跟进的申请。",
            tone: "neutral",
          },
        ]}
        breakdownTitle="申请状态"
        breakdown={[
          {
            label: "开放中",
            value: partnerSignals.openCount,
            note: "还在继续招募。",
            tone: "primary",
          },
          {
            label: "已关闭",
            value: partnerSignals.closedCount,
            note: "暂不再收新申请。",
            tone: "neutral",
          },
          {
            label: "已满员",
            value: partnerSignals.fullCount,
            note: "现在更适合看别的需求。",
            tone: "accent",
          },
          {
            label: "候补中",
            value: partnerSignals.waitlistMineCount,
            note: "你还在等待结果的申请。",
            tone: "sky",
          },
        ]}
        highlightsTitle="值得先看"
        highlights={[
          {
            label: "最热需求",
            value: partnerSignals.hottestPost?.title ?? "还没有明显热点",
            note: partnerSignals.hottestPost
              ? `累计收到 ${partnerSignals.hottestPost.applicationCount} 份申请`
              : "可以先看最新发布的需求。",
            href: partnerSignals.hottestPost ? `/partners/${partnerSignals.hottestPost.id}` : undefined,
          },
          {
            label: "审核压力",
            value: partnerSignals.pressurePost?.title ?? "暂时没有积压",
            note: partnerSignals.pressurePost
              ? `当前待处理 ${partnerSignals.pressurePost.pendingCount} 份申请`
              : "目前节奏还比较轻松。",
            href: partnerSignals.pressurePost ? `/partners/${partnerSignals.pressurePost.id}` : undefined,
          },
          {
            label: "主要类型",
            value: partnerSignals.topType ? partnerSignals.topType[0] : "还没有明显集中类型",
            note: partnerSignals.topType ? `当前共有 ${partnerSignals.topType[1]} 条` : "切换类型后会更清楚。",
          },
          {
            label: "我的进度",
            value: `${partnerSignals.pendingMineCount} 待处理 / ${partnerSignals.waitlistMineCount} 候补 / ${partnerSignals.acceptedMineCount} 通过`,
            note: "一眼看懂现在走到哪一步了。",
          },
        ]}
      />

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="module-surface">
        <div className="section-head">
          <div>
            <h2>筛选与浏览</h2>
            <p className="meta">切换视角、类型和关键词，快速找到现在最合适的需求。</p>
          </div>
        </div>

        <div className="module-stat-ribbon">
          <article className="module-stat-card">
            <span>当前结果</span>
            <strong>{filteredItems.length}</strong>
            <p>当前筛选后的结果。</p>
          </article>
          <article className="module-stat-card">
            <span>申请总量</span>
            <strong>{partnerSignals.totalApplications}</strong>
            <p>当前累计申请数。</p>
          </article>
          <article className="module-stat-card">
            <span>满员需求</span>
            <strong>{partnerSignals.fullCount}</strong>
            <p>现在更适合先看别的需求。</p>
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
        <StatePanel
          variant="loading"
          title="正在加载搭子需求"
          description="正在同步搭子列表。"
        />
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
              <span className="collection-meta-pill">联系说明：{item.contactLabel}</span>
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
          title="这里还没有搭子需求"
          description="发出第一条需求后，这里就会慢慢热起来。"
          actionLabel="去发布需求"
          actionHref="/partners/new"
        />
      ) : null}

      {!loading && data && data.items.length > 0 && filteredItems.length === 0 ? (
        <StatePanel
          variant="empty"
          title="没有找到符合条件的搭子需求"
          description="换个视角、类型或关键词，再继续看。"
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
