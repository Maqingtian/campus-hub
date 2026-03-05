"use client";

import { formatDate } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { getDisplayUserName } from "@/components/admin/admin-types";
import { useAdminOverview } from "@/components/admin/use-admin-overview";

export function AdminActivitiesPage() {
  const {
    loading,
    feedback,
    load,
    processingKey,
    visibleActivities,
    hiddenActivities,
    onToggleActivityVisibility,
  } = useAdminOverview();

  return (
    <main className="page-panel admin-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">活动可见性管理</h1>
        <button className="secondary" type="button" onClick={() => load(true)} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="list">
        <h2>可见活动</h2>
        <p className="meta">当前可见活动 {visibleActivities.length} 条。</p>

        {visibleActivities.map((item) => (
          <article key={item.id} className="card">
            <strong>{item.title}</strong>
            <p className="meta">
              发布者：{getDisplayUserName(item.organizer)} | 时间：{formatDate(item.startAt)} -{" "}
              {formatDate(item.endAt)}
            </p>
            <button
              type="button"
              onClick={() => onToggleActivityVisibility(item.id, item.isHidden)}
              disabled={processingKey === `activity:${item.id}`}
            >
              {processingKey === `activity:${item.id}` ? "处理中..." : "隐藏活动"}
            </button>
          </article>
        ))}
        {visibleActivities.length === 0 && <p>暂无可见活动。</p>}
      </section>

      <section className="list">
        <h2>隐藏活动</h2>
        <p className="meta">当前隐藏活动 {hiddenActivities.length} 条。</p>

        {hiddenActivities.map((item) => (
          <article key={item.id} className="card">
            <strong>{item.title}</strong>
            <p className="meta">
              隐藏时间：{item.hiddenAt ? formatDate(item.hiddenAt) : "-"} | 操作人：
              {getDisplayUserName(item.hiddenBy)}
            </p>
            <button
              type="button"
              onClick={() => onToggleActivityVisibility(item.id, item.isHidden)}
              disabled={processingKey === `activity:${item.id}`}
            >
              {processingKey === `activity:${item.id}` ? "处理中..." : "取消隐藏"}
            </button>
          </article>
        ))}
        {hiddenActivities.length === 0 && <p>暂无隐藏活动。</p>}
      </section>
    </main>
  );
}
