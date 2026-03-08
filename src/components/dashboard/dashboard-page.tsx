"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatDate, requestApi } from "@/components/common/api";
import { StatePanel } from "@/components/common/state-panel";

type DashboardResponse = {
  viewer: {
    isLoggedIn: boolean;
    name: string | null;
    role: string | null;
  };
  metrics: {
    questionCount: number;
    answerCount: number;
    activityCount: number;
    partnerPostCount: number;
    mapPlaceCount: number;
  };
  latest: {
    questions: Array<{
      id: string;
      title: string;
      createdAt: string;
      answerCount: number;
      author: {
        name: string | null;
        email: string | null;
      };
    }>;
    activities: Array<{
      id: string;
      title: string;
      startAt: string;
      endAt: string;
      location: string;
      registeredCount: number;
    }>;
    partnerPosts: Array<{
      id: string;
      title: string;
      status: "OPEN" | "CLOSED";
      createdAt: string;
      type: {
        name: string;
      };
    }>;
    mapPlaces: Array<{
      id: string;
      title: string;
      locationType: "MAP_POINT" | "CANTEEN_WINDOW";
      locationLabel: string;
      createdAt: string;
      category: {
        name: string;
      };
    }>;
  };
  todo: {
    unansweredMyQuestions: number;
    upcomingMyRegistrations: number;
    pendingReceivedApplications: number;
    pendingMyApplications: number;
  } | null;
};

function formatPartnerStatus(status: "OPEN" | "CLOSED") {
  return status === "OPEN" ? "招募中" : "已关闭";
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 读取首页聚合数据，用于总览卡片与最近动态展示。
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<DashboardResponse>("/api/dashboard");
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

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">校园协作驾驶舱</h1>
        <button className="secondary" type="button" onClick={load} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>

      {loading && !data && (
        <StatePanel
          variant="loading"
          title="正在加载首页总览"
          description="正在拉取问答、活动、搭子与地图的最新统计。"
        />
      )}

      {!loading && !data && error && (
        <StatePanel
          variant="error"
          title="首页数据加载失败"
          description={error}
          actions={
            <button className="secondary" type="button" onClick={() => load()}>
              重新加载
            </button>
          }
        />
      )}

      {data && (
        <>
          <section className="list">
            <h2>系统总览</h2>
            <div className="stat-grid">
              <article className="stat-card">
                <p className="meta">问题总数</p>
                <strong>{data.metrics.questionCount}</strong>
                <Link href="/questions">进入问答</Link>
              </article>
              <article className="stat-card">
                <p className="meta">回答总数</p>
                <strong>{data.metrics.answerCount}</strong>
                <Link href="/questions">查看互动</Link>
              </article>
              <article className="stat-card">
                <p className="meta">活动总数</p>
                <strong>{data.metrics.activityCount}</strong>
                <Link href="/activities">进入活动</Link>
              </article>
              <article className="stat-card">
                <p className="meta">搭子需求</p>
                <strong>{data.metrics.partnerPostCount}</strong>
                <Link href="/partners">进入搭子</Link>
              </article>
              <article className="stat-card">
                <p className="meta">地图地点</p>
                <strong>{data.metrics.mapPlaceCount}</strong>
                <Link href="/map">进入地图</Link>
              </article>
            </div>
          </section>

          <section className="list">
            <h2>我的待办</h2>
            {data.viewer.isLoggedIn ? (
              data.todo ? (
                <div className="stat-grid">
                  <article className="stat-card">
                    <p className="meta">我发布且未回复的问题</p>
                    <strong>{data.todo.unansweredMyQuestions}</strong>
                    <Link href="/me">查看工作台</Link>
                  </article>
                  <article className="stat-card">
                    <p className="meta">我报名的未结束活动</p>
                    <strong>{data.todo.upcomingMyRegistrations}</strong>
                    <Link href="/me">查看工作台</Link>
                  </article>
                  <article className="stat-card">
                    <p className="meta">我收到的待处理申请</p>
                    <strong>{data.todo.pendingReceivedApplications}</strong>
                    <Link href="/me">查看工作台</Link>
                  </article>
                  <article className="stat-card">
                    <p className="meta">我发出的待处理申请</p>
                    <strong>{data.todo.pendingMyApplications}</strong>
                    <Link href="/me">查看工作台</Link>
                  </article>
                </div>
              ) : (
                <StatePanel
                  variant="empty"
                  title="当前没有待办事项"
                  description="继续参与问答、活动或搭子互动后，这里会自动生成待办。"
                />
              )
            ) : (
              <StatePanel
                variant="empty"
                title="登录后可查看个人待办"
                description="登录后会展示你的问题进度、报名活动和搭子申请状态。"
                actionLabel="去登录"
                actionHref="/login?callbackUrl=/"
              />
            )}
          </section>

          <section className="list">
            <h2>最新动态</h2>
            <div className="dashboard-grid-two">
              <article className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3>问答</h3>
                  <Link href="/questions">更多</Link>
                </div>
                {data.latest.questions.map((item) => (
                  <div key={item.id} className="dashboard-line">
                    <Link href={`/questions/${item.id}`}>{item.title}</Link>
                    <p className="meta">
                      回答 {item.answerCount} 条 | {formatDate(item.createdAt)}
                    </p>
                  </div>
                ))}
                {data.latest.questions.length === 0 && <p>暂无问答动态。</p>}
              </article>

              <article className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3>活动</h3>
                  <Link href="/activities">更多</Link>
                </div>
                {data.latest.activities.map((item) => (
                  <div key={item.id} className="dashboard-line">
                    <strong>{item.title}</strong>
                    <p className="meta">
                      {item.location} | {formatDate(item.startAt)} | 报名 {item.registeredCount}
                    </p>
                  </div>
                ))}
                {data.latest.activities.length === 0 && <p>暂无活动动态。</p>}
              </article>

              <article className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3>搭子</h3>
                  <Link href="/partners">更多</Link>
                </div>
                {data.latest.partnerPosts.map((item) => (
                  <div key={item.id} className="dashboard-line">
                    <Link href={`/partners/${item.id}`}>{item.title}</Link>
                    <p className="meta">
                      {item.type.name} | {formatPartnerStatus(item.status)} | {formatDate(item.createdAt)}
                    </p>
                  </div>
                ))}
                {data.latest.partnerPosts.length === 0 && <p>暂无搭子动态。</p>}
              </article>

              <article className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3>地图</h3>
                  <Link href="/map">更多</Link>
                </div>
                {data.latest.mapPlaces.map((item) => (
                  <div key={item.id} className="dashboard-line">
                    <strong>{item.title}</strong>
                    <p className="meta">
                      {item.category.name} | {item.locationLabel} | {formatDate(item.createdAt)}
                    </p>
                  </div>
                ))}
                {data.latest.mapPlaces.length === 0 && <p>暂无地图动态。</p>}
              </article>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
