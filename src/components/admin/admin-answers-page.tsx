"use client";

import { formatDate } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { getDisplayUserName } from "@/components/admin/admin-types";
import { useAdminOverview } from "@/components/admin/use-admin-overview";

export function AdminAnswersPage() {
  const {
    loading,
    feedback,
    load,
    processingKey,
    activeAnswers,
    deletedAnswers,
    onDeleteAnswer,
  } = useAdminOverview();

  return (
    <main className="page-panel admin-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">回答管理</h1>
        <button className="secondary" type="button" onClick={() => load(true)} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="list">
        <h2>待治理回答</h2>
        <p className="meta">未删除回答 {activeAnswers.length} 条。</p>

        {activeAnswers.map((item) => (
          <article key={item.id} className="card">
            <p>
              <strong>所属问题：</strong>
              {item.question.title}
            </p>
            <p>{item.content.slice(0, 220)}</p>
            <p className="meta">
              回答者：{getDisplayUserName(item.author)} | 发布时间：{formatDate(item.createdAt)}
            </p>
            <div className="row">
              <button
                className="danger"
                type="button"
                onClick={() => onDeleteAnswer(item.id)}
                disabled={processingKey === `answer:${item.id}`}
              >
                {processingKey === `answer:${item.id}` ? "处理中..." : "软删除回答"}
              </button>
            </div>
          </article>
        ))}
        {activeAnswers.length === 0 && <p>暂无可删除回答。</p>}
      </section>

      <section className="list">
        <h2>已软删除回答</h2>
        <p className="meta">已删除回答 {deletedAnswers.length} 条。</p>

        {deletedAnswers.map((item) => (
          <article key={item.id} className="card">
            <p>
              <strong>所属问题：</strong>
              {item.question.title}
            </p>
            <p>{item.content.slice(0, 220)}</p>
            <p className="meta">
              删除时间：{item.deletedAt ? formatDate(item.deletedAt) : "-"} | 删除者：
              {getDisplayUserName(item.deletedBy)}
            </p>
          </article>
        ))}
        {deletedAnswers.length === 0 && <p>暂无软删除回答。</p>}
      </section>
    </main>
  );
}
