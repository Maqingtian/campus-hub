"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { formatDate, requestApi } from "@/components/common/api";

type SessionPayload = {
  user?: {
    id?: string;
    role?: string;
  };
} | null;

type PartnerType = {
  code: string;
  name: string;
};

type PartnerDetail = {
  id: string;
  title: string;
  content: string;
  status: "OPEN" | "CLOSED";
  maxMembers: number | null;
  acceptedCount: number;
  ownerId: string;
  type: {
    code: string;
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
  const [types, setTypes] = useState<PartnerType[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const [editingPost, setEditingPost] = useState(false);
  const [editingTypeCode, setEditingTypeCode] = useState("");
  const [editingTitle, setEditingTitle] = useState("");
  const [editingContent, setEditingContent] = useState("");
  const [editingMaxMembers, setEditingMaxMembers] = useState("");
  const [editingStatus, setEditingStatus] = useState<"OPEN" | "CLOSED">("OPEN");
  const [savingPost, setSavingPost] = useState(false);

  const { feedback, showSuccess, showError, clearFeedback } = useFeedback();

  // 读取当前登录会话，用于控制前端编辑权限。
  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session", {
        method: "GET",
        cache: "no-store",
      });
      const session = (await response.json()) as SessionPayload;
      setViewerId(session?.user?.id ?? null);
      setViewerRole(session?.user?.role ?? null);
    } catch {
      setViewerId(null);
      setViewerRole(null);
    }
  }, []);

  const loadTypes = useCallback(async () => {
    try {
      const list = await requestApi<PartnerType[]>("/api/partners/types");
      setTypes(list);
    } catch {
      setTypes([]);
    }
  }, []);

  // 读取详情并回填编辑表单默认值。
  const load = useCallback(async () => {
    if (!id) {
      return;
    }

    setLoading(true);
    try {
      const detail = await requestApi<PartnerDetail>(`/api/partners/${id}`);
      setData(detail);
      setEditingTypeCode(detail.type.code);
      setEditingTitle(detail.title);
      setEditingContent(detail.content);
      setEditingMaxMembers(detail.maxMembers ? String(detail.maxMembers) : "");
      setEditingStatus(detail.status);
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    load().catch(() => undefined);
    loadSession().catch(() => undefined);
    loadTypes().catch(() => undefined);
  }, [load, loadSession, loadTypes]);

  const canEditPost = useMemo(() => {
    if (!data || !viewerId) {
      return false;
    }
    return data.ownerId === viewerId || viewerRole === "ADMIN";
  }, [data, viewerId, viewerRole]);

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
    if (viewerId && viewerId === data.ownerId) {
      return false;
    }
    return data.status === "OPEN" && !capacityReached && data.myApplication === null;
  }, [capacityReached, data, viewerId]);

  const onApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) {
      return;
    }

    setSubmitting(true);
    clearFeedback();
    try {
      await requestApi(`/api/partners/${id}/applications`, {
        method: "POST",
        body: JSON.stringify({ message: message.trim() || undefined }),
      });
      setMessage("");
      showSuccess("申请已提交");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onReview = async (applicationId: string, status: "ACCEPTED" | "REJECTED") => {
    if (!id) {
      return;
    }

    setReviewingId(applicationId);
    clearFeedback();
    try {
      await requestApi(`/api/partners/${id}/applications/${applicationId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      showSuccess(status === "ACCEPTED" ? "已接受申请" : "已拒绝申请");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setReviewingId(null);
    }
  };

  const onSavePost = async () => {
    if (!id) {
      return;
    }

    setSavingPost(true);
    clearFeedback();
    try {
      await requestApi(`/api/partners/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          typeCode: editingTypeCode,
          title: editingTitle.trim(),
          content: editingContent.trim(),
          maxMembers: editingMaxMembers.trim().length > 0 ? Number(editingMaxMembers) : null,
          status: editingStatus,
        }),
      });
      setEditingPost(false);
      showSuccess("需求已更新");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setSavingPost(false);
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

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {!loading && !data && (
        <StatePanel
          variant="empty"
          title="未找到该搭子需求"
          description="该需求可能已被删除，或你当前无权访问。"
          actionLabel="返回搭子列表"
          actionHref="/partners"
        />
      )}

      {data && (
        <>
          {editingPost ? (
            <section className="list">
              <h2>编辑需求</h2>

              <label htmlFor="editTypeCode">类型</label>
              <select
                id="editTypeCode"
                value={editingTypeCode}
                onChange={(event) => setEditingTypeCode(event.target.value)}
              >
                {types.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>

              <label htmlFor="editTitle">标题</label>
              <input
                id="editTitle"
                value={editingTitle}
                onChange={(event) => setEditingTitle(event.target.value)}
              />

              <label htmlFor="editContent">内容</label>
              <textarea
                id="editContent"
                value={editingContent}
                onChange={(event) => setEditingContent(event.target.value)}
              />

              <label htmlFor="editMaxMembers">人数上限（可选）</label>
              <input
                id="editMaxMembers"
                type="number"
                min={1}
                value={editingMaxMembers}
                onChange={(event) => setEditingMaxMembers(event.target.value)}
              />

              <label htmlFor="editStatus">状态</label>
              <select
                id="editStatus"
                value={editingStatus}
                onChange={(event) => setEditingStatus(event.target.value as "OPEN" | "CLOSED")}
              >
                <option value="OPEN">招募中</option>
                <option value="CLOSED">已关闭</option>
              </select>

              <div className="row">
                <button
                  type="button"
                  onClick={onSavePost}
                  disabled={
                    savingPost ||
                    editingTypeCode.length === 0 ||
                    editingTitle.trim().length === 0 ||
                    editingContent.trim().length === 0
                  }
                >
                  {savingPost ? "保存中..." : "保存需求"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setEditingPost(false);
                    setEditingTypeCode(data.type.code);
                    setEditingTitle(data.title);
                    setEditingContent(data.content);
                    setEditingMaxMembers(data.maxMembers ? String(data.maxMembers) : "");
                    setEditingStatus(data.status);
                  }}
                >
                  取消
                </button>
              </div>
            </section>
          ) : (
            <>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h1 className="page-title">{data.title}</h1>
                {canEditPost && (
                  <button className="secondary" type="button" onClick={() => setEditingPost(true)}>
                    编辑需求
                  </button>
                )}
              </div>
              <p>{data.content}</p>
            </>
          )}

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
              <p className="meta">提交申请需要先完成 GitHub 登录。</p>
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
              当前需求暂不可申请，
              {data.status !== "OPEN" ? "该需求已关闭。" : "该需求已达到人数上限。"}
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
