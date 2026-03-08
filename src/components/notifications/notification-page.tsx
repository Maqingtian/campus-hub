"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDate, requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";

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

export function NotificationPage() {
  const [data, setData] = useState<NotificationListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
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

        const result = await requestApi<NotificationListResponse>(
          `/api/notifications?${query.toString()}`,
        );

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

  const unreadCount = useMemo(
    () => (data?.items ?? []).filter((item) => !item.isRead).length,
    [data?.items],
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
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">站内通知</h1>
        <div className="row">
          <button className="secondary" type="button" onClick={() => load(true)} disabled={loading}>
            {loading ? "刷新中..." : "刷新"}
          </button>
          <button className="secondary" type="button" onClick={onMarkAllRead}>
            全部标记已读
          </button>
        </div>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="list">
        <h2>筛选与总览</h2>
        <div className="row">
          <button
            className={onlyUnread ? "secondary" : ""}
            type="button"
            onClick={() => {
              setPage(1);
              setOnlyUnread(false);
            }}
          >
            全部通知
          </button>
          <button
            className={onlyUnread ? "" : "secondary"}
            type="button"
            onClick={() => {
              setPage(1);
              setOnlyUnread(true);
            }}
          >
            仅未读
          </button>
        </div>
        {loading && !data ? (
          <StatePanel
            variant="loading"
            title="正在加载通知数据"
            description="通知加载完成后可批量标记为已读。"
          />
        ) : (
          <p className="meta">
            当前页共 {data?.items.length ?? 0} 条通知，未读 {unreadCount} 条。
          </p>
        )}
        <div className="row">
          <label htmlFor="notificationPageSize">每页条数</label>
          <select
            id="notificationPageSize"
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

      <section className="list">
        {(data?.items ?? []).map((item) => (
          <article key={item.id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{item.title}</strong>
              <span className="meta">{item.isRead ? "已读" : "未读"}</span>
            </div>
            {item.content && <p>{item.content}</p>}
            <p className="meta">
              触发人：{item.actor?.name ?? item.actor?.email ?? "系统"} | 类型：{item.type} | 时间：
              {formatDate(item.createdAt)}
            </p>
            <div className="row">
              {item.link && <Link href={item.link}>查看详情</Link>}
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
        ))}
        {!loading && (data?.items.length ?? 0) === 0 && (
          <StatePanel
            variant="empty"
            title="当前暂无通知"
            description="当你收到回答、搭子申请或地图评价时，会在这里集中提醒。"
            actions={
              <>
                <Link href="/questions">去问答</Link>
                <Link href="/partners">去搭子</Link>
              </>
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
