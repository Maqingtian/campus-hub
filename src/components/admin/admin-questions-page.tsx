"use client";

import { formatDate } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { getDisplayUserName } from "@/components/admin/admin-types";
import { useAdminOverview } from "@/components/admin/use-admin-overview";

export function AdminQuestionsPage() {
  const {
    loading,
    feedback,
    load,
    processingKey,
    activeQuestions,
    deletedQuestions,
    onDeleteQuestion,
  } = useAdminOverview();

  return (
    <main className="page-panel admin-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">问题管理</h1>
        <button className="secondary" type="button" onClick={() => load(true)} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {loading && activeQuestions.length === 0 && deletedQuestions.length === 0 && (
        <StatePanel
          variant="loading"
          title="正在加载问题治理数据"
          description="加载完成后可直接执行问题软删除操作。"
        />
      )}

      <section className="list">
        <h2>待治理问题</h2>
        <p className="meta">未删除问题 {activeQuestions.length} 条。</p>

        {activeQuestions.map((item) => (
          <article key={item.id} className="card">
            <strong>{item.title}</strong>
            <p className="meta">
              发布者：{getDisplayUserName(item.author)} | 发布时间：{formatDate(item.createdAt)}
            </p>
            <div className="row">
              <button
                className="danger"
                type="button"
                onClick={() => onDeleteQuestion(item.id)}
                disabled={processingKey === `question:${item.id}`}
              >
                {processingKey === `question:${item.id}` ? "处理中..." : "软删除问题"}
              </button>
            </div>
          </article>
        ))}
        {activeQuestions.length === 0 && (
          <StatePanel
            variant="empty"
            title="暂无可删除的问题"
            description="当前没有需要治理的问题内容。"
          />
        )}
      </section>

      <section className="list">
        <h2>已软删除问题</h2>
        <p className="meta">已删除问题 {deletedQuestions.length} 条。</p>

        {deletedQuestions.map((item) => (
          <article key={item.id} className="card">
            <strong>{item.title}</strong>
            <p className="meta">
              删除时间：{item.deletedAt ? formatDate(item.deletedAt) : "-"} | 删除者：
              {getDisplayUserName(item.deletedBy)}
            </p>
          </article>
        ))}
        {deletedQuestions.length === 0 && (
          <StatePanel
            variant="empty"
            title="暂无软删除问题"
            description="执行问题软删除后会在这里展示审计结果。"
          />
        )}
      </section>
    </main>
  );
}
