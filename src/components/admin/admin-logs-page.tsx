"use client";

import { formatDate } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { getDisplayUserName } from "@/components/admin/admin-types";
import { useAdminOverview } from "@/components/admin/use-admin-overview";

export function AdminLogsPage() {
  const { data, loading, feedback, load } = useAdminOverview();

  return (
    <main className="page-panel admin-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">管理员操作日志</h1>
        <button className="secondary" type="button" onClick={() => load(true)} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {loading && (data?.logs.length ?? 0) === 0 && (
        <StatePanel
          variant="loading"
          title="正在加载管理员审计日志"
          description="加载完成后可追踪问题删除、回答删除和活动隐藏操作。"
        />
      )}

      <section className="list">
        <h2>审计记录</h2>
        {(data?.logs ?? []).map((item) => (
          <article key={item.id} className="card">
            <p>
              <strong>{item.action}</strong>
            </p>
            <p className="meta">
              目标：{item.targetType} / {item.targetId}
            </p>
            <p className="meta">
              操作人：{getDisplayUserName(item.actor)} | 时间：{formatDate(item.createdAt)}
            </p>
            <p className="meta">详情：{item.detail ? JSON.stringify(item.detail) : "无"}</p>
          </article>
        ))}
        {(data?.logs.length ?? 0) === 0 && (
          <StatePanel
            variant="empty"
            title="暂无管理员操作记录"
            description="管理员执行治理操作后会自动写入审计日志。"
          />
        )}
      </section>
    </main>
  );
}
