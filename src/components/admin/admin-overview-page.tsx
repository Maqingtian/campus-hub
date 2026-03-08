"use client";

import Link from "next/link";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useAdminOverview } from "@/components/admin/use-admin-overview";

export function AdminOverviewPage() {
  const {
    data,
    loading,
    feedback,
    load,
    activeQuestions,
    deletedQuestions,
    activeAnswers,
    deletedAnswers,
    visibleActivities,
    hiddenActivities,
  } = useAdminOverview();

  const totalLogs = data?.logs.length ?? 0;

  return (
    <main className="page-panel admin-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">管理总览</h1>
        <button className="secondary" type="button" onClick={() => load(true)} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {loading && !data && (
        <StatePanel
          variant="loading"
          title="正在加载管理台数据"
          description="加载完成后会展示问题、回答、活动与审计日志的实时统计。"
        />
      )}

      {data && (
        <>
          <section className="list">
            <h2>运行状态</h2>
            <div className="stat-grid">
              <article className="stat-card">
                <p className="meta">问题（未删/已删）</p>
                <strong>
                  {activeQuestions.length}/{deletedQuestions.length}
                </strong>
              </article>
              <article className="stat-card">
                <p className="meta">回答（未删/已删）</p>
                <strong>
                  {activeAnswers.length}/{deletedAnswers.length}
                </strong>
              </article>
              <article className="stat-card">
                <p className="meta">活动（可见/隐藏）</p>
                <strong>
                  {visibleActivities.length}/{hiddenActivities.length}
                </strong>
              </article>
              <article className="stat-card">
                <p className="meta">最近审计记录</p>
                <strong>{totalLogs}</strong>
              </article>
            </div>
          </section>

          <section className="list">
            <h2>快捷入口</h2>
            <div className="admin-entry-grid">
              <Link href="/admin/questions" className="admin-entry-card">
                <h3>问题管理</h3>
                <p className="meta">执行问题软删除与异常内容治理。</p>
              </Link>
              <Link href="/admin/answers" className="admin-entry-card">
                <h3>回答管理</h3>
                <p className="meta">快速定位违规回答并执行软删除。</p>
              </Link>
              <Link href="/admin/activities" className="admin-entry-card">
                <h3>活动管理</h3>
                <p className="meta">活动可见性治理与隐藏恢复。</p>
              </Link>
              <Link href="/admin/logs" className="admin-entry-card">
                <h3>操作日志</h3>
                <p className="meta">审计管理员操作记录与轨迹。</p>
              </Link>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
