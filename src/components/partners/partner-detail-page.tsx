"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ErrorBanner } from "@/components/common/error-banner";
import { formatDate, requestApi } from "@/components/common/api";

type PartnerDetail = {
  id: string;
  title: string;
  content: string;
  status: "OPEN" | "CLOSED";
  maxMembers: number | null;
  acceptedCount: number;
  ownerId: string;
  type: {
    name: string;
  };
  owner: {
    name: string | null;
    email: string | null;
  };
  myApplication: {
    id: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED";
  } | null;
  applications:
    | Array<{
        id: string;
        status: "PENDING" | "ACCEPTED" | "REJECTED";
        message: string | null;
        createdAt: string;
        applicant: {
          name: string | null;
          email: string | null;
        };
      }>
    | null;
};

function formatApplicationStatus(status: "PENDING" | "ACCEPTED" | "REJECTED") {
  if (status === "PENDING") {
    return "待处理";
  }
  if (status === "ACCEPTED") {
    return "已通过";
  }
  return "已拒绝";
}

export function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [data, setData] = useState<PartnerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      return;
    }

    setLoading(true);
    try {
      const detail = await requestApi<PartnerDetail>(`/api/partners/${id}`);
      setData(detail);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const capacityReached = useMemo(() => {
    if (!data || data.maxMembers === null) {
      return false;
    }
    return data.acceptedCount >= data.maxMembers;
  }, [data]);

  const canApply = useMemo(() => {
    if (!data) {
      return false;
    }
    return data.status === "OPEN" && !capacityReached && data.myApplication === null;
  }, [capacityReached, data]);

  const onApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await requestApi(`/api/partners/${id}/applications`, {
        method: "POST",
        body: JSON.stringify({ message: message.trim() || undefined }),
      });
      setMessage("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onReview = async (applicationId: string, status: "ACCEPTED" | "REJECTED") => {
    if (!id) {
      return;
    }

    setReviewingId(applicationId);
    setError(null);
    try {
      await requestApi(`/api/partners/${id}/applications/${applicationId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Link href="/partners">返回搭子列表</Link>
        <button className="secondary" type="button" onClick={load} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>
      <ErrorBanner message={error} />

      {!loading && !data && <p>未找到该搭子需求，可能已被删除。</p>}

      {data && (
        <>
          <h1 className="page-title">{data.title}</h1>
          <p>{data.content}</p>
          <p className="meta">
            类型：{data.type.name} | 发布者：{data.owner.name ?? data.owner.email ?? "匿名"} | 状态：
            {data.status === "OPEN" ? "招募中" : "已关闭"} | 已接受：{data.acceptedCount}
            {data.maxMembers ? `/${data.maxMembers}` : ""}
          </p>

          {data.myApplication ? (
            <p className="meta">你的申请状态：{formatApplicationStatus(data.myApplication.status)}</p>
          ) : canApply ? (
            <form className="list" onSubmit={onApply}>
              <h2>申请加入</h2>
              <p className="meta">提交申请需要完成 GitHub 登录。</p>
              <label htmlFor="message">申请备注</label>
              <textarea
                id="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="可填写你的时间安排、目标等信息"
              />
              <div className="row">
                <button type="submit" disabled={submitting}>
                  {submitting ? "提交中..." : "申请加入"}
                </button>
              </div>
            </form>
          ) : (
            <p className="meta">
              当前需求暂不可申请：
              {data.status !== "OPEN" ? "该需求已关闭。" : "已达到人数上限。"}
            </p>
          )}

          {data.applications && (
            <section className="list">
              <h2>收到的申请</h2>
              {data.applications.map((item) => (
                <article key={item.id} className="card">
                  <p>
                    {item.applicant.name ?? item.applicant.email ?? "匿名"} |{" "}
                    {formatApplicationStatus(item.status)}
                  </p>
                  <p>{item.message ?? "无备注"}</p>
                  <p className="meta">{formatDate(item.createdAt)}</p>
                  {item.status === "PENDING" && (
                    <div className="row">
                      <button
                        onClick={() => onReview(item.id, "ACCEPTED")}
                        disabled={reviewingId === item.id}
                      >
                        {reviewingId === item.id ? "处理中..." : "接受"}
                      </button>
                      <button
                        className="danger"
                        onClick={() => onReview(item.id, "REJECTED")}
                        disabled={reviewingId === item.id}
                      >
                        {reviewingId === item.id ? "处理中..." : "拒绝"}
                      </button>
                    </div>
                  )}
                </article>
              ))}
              {data.applications.length === 0 && <p>暂无申请。</p>}
            </section>
          )}
        </>
      )}
    </main>
  );
}
