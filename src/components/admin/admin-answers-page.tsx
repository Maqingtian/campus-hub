"use client";

import { formatDate } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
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

      {loading && activeAnswers.length === 0 && deletedAnswers.length === 0 && (
        <StatePanel
          variant="loading"
          title="正在加载回答治理数据"
          description="加载完成后可对回答执行软删除。"
        />
      )}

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
        {activeAnswers.length === 0 && (
          <StatePanel
            variant="empty"
            title="暂无可删除回答"
            description="当前没有需要治理的回答内容。"
          />
        )}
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
        {deletedAnswers.length === 0 && (
          <StatePanel
            variant="empty"
            title="暂无软删除回答"
            description="执行回答软删除后会在这里显示。"
          />
        )}
      </section>
    </main>
  );
}
