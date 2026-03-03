"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/common/error-banner";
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
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await requestApi<ActivityListResponse>("/api/activities?page=1&pageSize=20");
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

  // 前端筛选只作用在当前页数据，不影响后端分页与权限规则。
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
    setError(null);
    try {
      await requestApi(`/api/activities/${id}/registrations`, { method: "POST" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const onCancel = async (id: string) => {
    setProcessingId(id);
    setError(null);
    try {
      await requestApi(`/api/activities/${id}/registrations/me`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">活动列表</h1>
        <div className="row">
          <button className="secondary" type="button" onClick={load} disabled={loading}>
            {loading ? "刷新中..." : "刷新"}
          </button>
          <Link href="/activities/new">发布活动</Link>
        </div>
      </div>
      <ErrorBanner message={error} />

      <section className="list">
        <h2>筛选与总览</h2>
        <input
          placeholder="按标题、内容或地点筛选"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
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
          <p className="meta">正在加载活动数据...</p>
        ) : (
          <p className="meta">
            共 {data?.total ?? 0} 个活动，当前显示 {filteredItems.length} 个。报名与发布活动需要先完成
            GitHub 登录。
          </p>
        )}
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
        {!loading && data && data.items.length === 0 && <p>暂无活动。可先发布一个活动用于测试流程。</p>}
        {!loading && data && data.items.length > 0 && filteredItems.length === 0 && (
          <p>没有匹配当前筛选条件的活动。</p>
        )}
      </div>
    </main>
  );
}
