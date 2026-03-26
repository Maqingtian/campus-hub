"use client";

import Link from "next/link";
import { AdminReportCard } from "@/components/ai/admin-report-card";
import { getDisplayUserName } from "@/components/admin/admin-types";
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
  const totalUsers = data?.users.length ?? 0;
  const verifiedUsers = (data?.users ?? []).filter((item) => item.emailVerifiedAt !== null);
  const passwordEnabledUsers = (data?.users ?? []).filter((item) => item.localCredential !== null);
  const recentLogs = (data?.logs ?? []).slice(0, 8);
  const governanceFeed = [
    ...deletedQuestions.slice(0, 3).map((item) => ({
      id: `question:${item.id}`,
      title: `问题已软删除：${item.title}`,
      description: `发布者：${getDisplayUserName(item.author)}，删除执行者：${getDisplayUserName(item.deletedBy)}`,
    })),
    ...deletedAnswers.slice(0, 3).map((item) => ({
      id: `answer:${item.id}`,
      title: `回答已软删除：${item.question.title}`,
      description: `回答者：${getDisplayUserName(item.author)}，删除执行者：${getDisplayUserName(item.deletedBy)}`,
    })),
    ...hiddenActivities.slice(0, 3).map((item) => ({
      id: `activity:${item.id}`,
      title: `活动已隐藏：${item.title}`,
      description: `组织者：${getDisplayUserName(item.organizer)}，执行者：${getDisplayUserName(item.hiddenBy)}`,
    })),
  ].slice(0, 8);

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
              <article className="stat-card">
                <p className="meta">账号（已验证/已启用密码）</p>
                <strong>
                  {verifiedUsers.length}/{passwordEnabledUsers.length}
                </strong>
              </article>
            </div>
          </section>

          <section className="list">
            <h2>账号状态</h2>
            <p className="meta">方便快速确认邮箱验证、密码登录和邮件提醒状态。</p>
            <div className="stat-grid">
              <article className="stat-card">
                <p className="meta">可见账号</p>
                <strong>{totalUsers}</strong>
              </article>
              <article className="stat-card">
                <p className="meta">已验证邮箱</p>
                <strong>{verifiedUsers.length}</strong>
              </article>
              <article className="stat-card">
                <p className="meta">已启用密码登录</p>
                <strong>{passwordEnabledUsers.length}</strong>
              </article>
              <article className="stat-card">
                <p className="meta">邮件通知开启</p>
                <strong>{(data?.users ?? []).filter((item) => item.emailNotificationsEnabled).length}</strong>
              </article>
            </div>
            <div className="list">
              {(data?.users ?? []).slice(0, 12).map((item) => (
                <article key={item.id} className="card">
                  <p>
                    <strong>{getDisplayUserName(item)}</strong>
                  </p>
                  <p className="meta">
                    角色：{item.role === "ADMIN" ? "管理员" : "普通用户"} | 邮箱：
                    {item.email ?? "未绑定"}
                  </p>
                  <p className="meta">
                    邮箱验证：{item.emailVerifiedAt ? "已验证" : "待验证"} | 密码登录：
                    {item.localCredential ? "已启用" : "未启用"} | 邮件通知：
                    {item.emailNotificationsEnabled ? "开启" : "关闭"}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="list">
            <h2>快捷入口</h2>
            <div className="admin-entry-grid">
              <Link href="/admin/questions" className="admin-entry-card">
                <h3>问题管理</h3>
                <p className="meta">处理问题内容，必要时可执行软删除。</p>
              </Link>
              <Link href="/admin/answers" className="admin-entry-card">
                <h3>回答管理</h3>
                <p className="meta">快速定位违规回答并执行软删除。</p>
              </Link>
              <Link href="/admin/activities" className="admin-entry-card">
                <h3>活动管理</h3>
                <p className="meta">处理活动可见性和隐藏恢复。</p>
              </Link>
              <Link href="/admin/logs" className="admin-entry-card">
                <h3>操作日志</h3>
                <p className="meta">审计管理员操作记录与轨迹。</p>
              </Link>
            </div>
          </section>

          <section className="list">
            <AdminReportCard />
          </section>

          <section className="dashboard-grid-two">
            <article className="list">
              <h2>近期处理记录</h2>
              <p className="meta">最近处理过什么，一眼就能回看。</p>
              <div className="list">
                {recentLogs.map((item) => (
                  <article key={item.id} className="card">
                    <p>
                      <strong>{item.action}</strong>
                    </p>
                    <p className="meta">
                      执行者：{getDisplayUserName(item.actor)} | 目标类型：{item.targetType} | {new Date(item.createdAt).toLocaleString("zh-CN", { hour12: false })}
                    </p>
                  </article>
                ))}
                {recentLogs.length === 0 && <p>暂时还没有新的处理记录。</p>}
              </div>
            </article>

            <article className="list">
              <h2>已处理内容</h2>
              <p className="meta">这里汇总最近处理过的问题、回答和活动。</p>
              <div className="list">
                {governanceFeed.map((item) => (
                  <article key={item.id} className="card">
                    <p>
                      <strong>{item.title}</strong>
                    </p>
                    <p className="meta">{item.description}</p>
                  </article>
                ))}
                {governanceFeed.length === 0 && <p>当前还没有已处理内容。</p>}
              </div>
            </article>
          </section>
        </>
      )}
    </main>
  );
}
