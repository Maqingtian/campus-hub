"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { formatDate, requestApi } from "@/components/common/api";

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
        const result = await requestApi<ActivityListResponse>(
          `/api/activities?page=${page}&pageSize=${pageSize}`,
        );
        setData(result);
        if (showRefreshNotice) {
          showSuccess("活动列表已刷新");
        }
      } catch (err) {
        showError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, showError, showSuccess],
  );

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  // 前端筛选仅作用于当前页数据，不影响后端分页与权限规则。
  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const key = keyword.trim().toLowerCase();

    return source.filter((item) => {
      const timeStatus = resolveActivityTimeStatus(item.startAt, item.endAt);
      const matchStatus = statusFilter === "ALL" ? true : timeStatus === statusFilter;
      const matchKeyword =
        key.length === 0
          ? true
          : item.title.toLowerCase().includes(key) ||
            item.content.toLowerCase().includes(key) ||
            item.location.toLowerCase().includes(key);
      return matchStatus && matchKeyword;
    });
  }, [data?.items, keyword, statusFilter]);

  const onRegister = async (id: string) => {
    setProcessingId(id);
    clearFeedback();
    try {
      await requestApi(`/api/activities/${id}/registrations`, { method: "POST" });
      showSuccess("报名成功");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const onCancel = async (id: string) => {
    setProcessingId(id);
    clearFeedback();
    try {
      await requestApi(`/api/activities/${id}/registrations/me`, { method: "DELETE" });
      showSuccess("已取消报名");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">活动列表</h1>
        <div className="row">
          <button
            className="secondary"
            type="button"
            onClick={() => load(true)}
            disabled={loading}
          >
            {loading ? "刷新中..." : "刷新"}
          </button>
          <Link href="/activities/new">发布活动</Link>
        </div>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="list">
        <h2>筛选与总览</h2>
        <input
          placeholder="按标题、内容或地点筛选"
          value={keyword}
          onChange={(event) => {
            clearFeedback();
            setKeyword(event.target.value);
          }}
        />
        <div className="row">
          <button
            className={statusFilter === "ALL" ? "" : "secondary"}
            type="button"
            onClick={() => setStatusFilter("ALL")}
          >
            全部
          </button>
          <button
            className={statusFilter === "UPCOMING" ? "" : "secondary"}
            type="button"
            onClick={() => setStatusFilter("UPCOMING")}
          >
            未开始
          </button>
          <button
            className={statusFilter === "ONGOING" ? "" : "secondary"}
            type="button"
            onClick={() => setStatusFilter("ONGOING")}
          >
            进行中
          </button>
          <button
            className={statusFilter === "FINISHED" ? "" : "secondary"}
            type="button"
            onClick={() => setStatusFilter("FINISHED")}
          >
            已结束
          </button>
        </div>
        {loading && !data ? (
          <StatePanel
            variant="loading"
            title="正在加载活动数据"
            description="列表加载完成后会展示报名人数与活动状态。"
          />
        ) : (
          <p className="meta">
            共 {data?.total ?? 0} 个活动，当前显示 {filteredItems.length} 个。报名与发布活动需要先完成
            GitHub 登录。
          </p>
        )}
        <div className="row">
          <label htmlFor="activityPageSize">每页条数</label>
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
        </div>
      </section>

      <div className="list">
        {filteredItems.map((item) => {
          const status = resolveActivityTimeStatus(item.startAt, item.endAt);
          const capacityText =
            item.capacity === null
              ? `报名人数：${item.registeredCount}`
              : `报名人数：${item.registeredCount}/${item.capacity}`;

          return (
            <article key={item.id} className="card">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{item.title}</strong>
                <span className="meta">状态：{formatActivityStatus(status)}</span>
              </div>
              <p>{item.content}</p>
              <p className="meta">
                地点：{item.location} | 时间：{formatDate(item.startAt)} - {formatDate(item.endAt)} |{" "}
                {capacityText}
              </p>
              <div className="row">
                {item.myRegistrationStatus === "REGISTERED" ? (
                  <button
                    className="secondary"
                    onClick={() => onCancel(item.id)}
                    disabled={processingId === item.id}
                  >
                    {processingId === item.id ? "处理中..." : "取消报名"}
                  </button>
                ) : status === "FINISHED" ? (
                  <button className="secondary" disabled>
                    活动已结束
                  </button>
                ) : (
                  <button onClick={() => onRegister(item.id)} disabled={processingId === item.id}>
                    {processingId === item.id ? "处理中..." : "报名"}
                  </button>
                )}
                {item.isHidden && <span className="meta">该活动当前为隐藏状态</span>}
              </div>
            </article>
          );
        })}
        {!loading && data && data.items.length === 0 && (
          <StatePanel
            variant="empty"
            title="当前还没有活动"
            description="可以先发布一个活动，验证报名与取消报名流程。"
            actionLabel="去发布活动"
            actionHref="/activities/new"
          />
        )}
        {!loading && data && data.items.length > 0 && filteredItems.length === 0 && (
          <StatePanel
            variant="empty"
            title="没有匹配当前筛选条件的活动"
            description="可切换活动状态筛选或清空关键词后重试。"
          />
        )}
      </div>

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
