"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorBanner } from "@/components/common/error-banner";
import { formatDate, requestApi } from "@/components/common/api";

type WorkspacePageProps = {
  initialLoggedIn: boolean;
};

type WorkspaceResponse = {
  myQuestions: Array<{
    id: string;
    title: string;
    createdAt: string;
    answerCount: number;
  }>;
  myOrganizedActivities: Array<{
    id: string;
    title: string;
    startAt: string;
    endAt: string;
    isHidden: boolean;
  }>;
  myRegisteredActivities: Array<{
    id: string;
    status: "REGISTERED" | "CANCELED";
    updatedAt: string;
    activity: {
      id: string;
      title: string;
      startAt: string;
      endAt: string;
    };
  }>;
  myPartnerPosts: Array<{
    id: string;
    title: string;
    status: "OPEN" | "CLOSED";
    maxMembers: number | null;
    createdAt: string;
    pendingCount: number;
    acceptedCount: number;
    rejectedCount: number;
    type: {
      name: string;
    };
  }>;
  myPartnerApplications: Array<{
    id: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED";
    createdAt: string;
    post: {
      id: string;
      title: string;
      owner: {
        name: string | null;
        email: string | null;
      };
    };
  }>;
  myMapPlaces: Array<{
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

function formatApplyStatus(status: "PENDING" | "ACCEPTED" | "REJECTED") {
  if (status === "PENDING") {
    return "待处理";
  }
  if (status === "ACCEPTED") {
    return "已通过";
  }
  return "已拒绝";
}

export function WorkspacePage({ initialLoggedIn }: WorkspacePageProps) {
  const [data, setData] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 读取当前登录用户的工作台聚合数据。
  const load = async () => {
    setLoading(true);
    setError(null);
    setLoginRequired(false);
    try {
      const result = await requestApi<WorkspaceResponse>("/api/me/overview");
      setData(result);
    } catch (err) {
      const message = (err as Error).message;
      if (message.includes("未登录")) {
        setLoginRequired(true);
        setData(null);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialLoggedIn) {
      load().catch(() => undefined);
      return;
    }

    setLoginRequired(true);
  }, [initialLoggedIn]);

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">我的工作台</h1>
        <button className="secondary" type="button" onClick={load} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>
      <ErrorBanner message={error} />

      {loginRequired && (
        <section className="list">
          <p>登录后可查看你的发布、参与、申请与地图记录。</p>
          <div className="row">
            <Link href="/api/auth/signin?callbackUrl=/me">前往 GitHub 登录</Link>
          </div>
        </section>
      )}

      {data && (
        <>
          <section className="list">
            <h2>我发布的问题</h2>
            {data.myQuestions.map((item) => (
              <article key={item.id} className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <Link href={`/questions/${item.id}`}>{item.title}</Link>
                  <span className="meta">回答 {item.answerCount}</span>
                </div>
                <p className="meta">{formatDate(item.createdAt)}</p>
              </article>
            ))}
            {data.myQuestions.length === 0 && <p>你还没有发布问题。</p>}
          </section>

          <section className="list">
            <h2>我组织的活动</h2>
            {data.myOrganizedActivities.map((item) => (
              <article key={item.id} className="card">
                <strong>{item.title}</strong>
                <p className="meta">
                  {formatDate(item.startAt)} - {formatDate(item.endAt)} |{" "}
                  {item.isHidden ? "已隐藏" : "可见"}
                </p>
              </article>
            ))}
            {data.myOrganizedActivities.length === 0 && <p>你还没有发布活动。</p>}
          </section>

          <section className="list">
            <h2>我报名的活动</h2>
            {data.myRegisteredActivities.map((item) => (
              <article key={item.id} className="card">
                <strong>{item.activity.title}</strong>
                <p className="meta">
                  报名状态：{item.status} | 更新时间：{formatDate(item.updatedAt)} | 活动时间：
                  {formatDate(item.activity.startAt)}
                </p>
              </article>
            ))}
            {data.myRegisteredActivities.length === 0 && <p>你还没有报名活动。</p>}
          </section>

          <section className="list">
            <h2>我发布的搭子需求</h2>
            {data.myPartnerPosts.map((item) => (
              <article key={item.id} className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <Link href={`/partners/${item.id}`}>{item.title}</Link>
                  <span className="meta">{item.status === "OPEN" ? "招募中" : "已关闭"}</span>
                </div>
                <p className="meta">
                  类型：{item.type.name} | 待处理：{item.pendingCount} | 已通过：{item.acceptedCount} |
                  已拒绝：{item.rejectedCount}
                  {item.maxMembers ? ` | 上限：${item.maxMembers}` : ""}
                </p>
              </article>
            ))}
            {data.myPartnerPosts.length === 0 && <p>你还没有发布搭子需求。</p>}
          </section>

          <section className="list">
            <h2>我发出的搭子申请</h2>
            {data.myPartnerApplications.map((item) => (
              <article key={item.id} className="card">
                <Link href={`/partners/${item.post.id}`}>{item.post.title}</Link>
                <p className="meta">
                  申请状态：{formatApplyStatus(item.status)} | 发布者：
                  {item.post.owner.name ?? item.post.owner.email ?? "匿名"} | {formatDate(item.createdAt)}
                </p>
              </article>
            ))}
            {data.myPartnerApplications.length === 0 && <p>你还没有发起搭子申请。</p>}
          </section>

          <section className="list">
            <h2>我添加的地图地点</h2>
            {data.myMapPlaces.map((item) => (
              <article key={item.id} className="card">
                <strong>{item.title}</strong>
                <p className="meta">
                  {item.category.name} | {item.locationLabel} | {formatDate(item.createdAt)}
                </p>
              </article>
            ))}
            {data.myMapPlaces.length === 0 && <p>你还没有添加地图地点。</p>}
          </section>
        </>
      )}
    </main>
  );
}
