"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ClipboardList,
  PenSquare,
  RefreshCw,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useParams } from "next/navigation";
import { AiPresenceBanner } from "@/components/ai/ai-presence-banner";
import { PartnerApplicationAssistant } from "@/components/ai/partner-application-assistant";
import { formatDate, requestApi } from "@/components/common/api";
import { DetailSpotlight } from "@/components/common/detail-spotlight";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { campusMedia } from "@/constants/campus-media";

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

type PartnerApplicationStatus = "PENDING" | "WAITLIST" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";

type PartnerDetail = {
  id: string;
  title: string;
  content: string;
  meetingPoint: string | null;
  scheduleText: string | null;
  contactNote: string | null;
  locationLabel: string;
  scheduleLabel: string;
  contactLabel: string;
  status: "OPEN" | "CLOSED";
  maxMembers: number | null;
  acceptedCount: number;
  pendingCount: number;
  waitlistCount: number;
  rejectedCount: number;
  withdrawnCount: number;
  applicationCount: number;
  isFull: boolean;
  remainingSlots: number | null;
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
    status: PartnerApplicationStatus;
    message: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
  acceptedMembers:
    | Array<{
        id: string;
        applicantId: string;
        createdAt: string;
        applicant: {
          name: string | null;
          email: string | null;
        };
      }>
    | null;
  applications:
    | Array<{
        id: string;
        status: PartnerApplicationStatus;
        message: string | null;
        applicantId: string;
        reviewedAt: string | null;
        reviewedById: string | null;
        createdAt: string;
        updatedAt: string;
        applicant: {
          name: string | null;
          email: string | null;
        };
      }>
    | null;
};

function formatApplicationStatus(status: PartnerApplicationStatus) {
  if (status === "PENDING") {
    return "待处理";
  }
  if (status === "WAITLIST") {
    return "候补中";
  }
  if (status === "ACCEPTED") {
    return "已通过";
  }
  if (status === "REJECTED") {
    return "已拒绝";
  }
  return "已撤回";
}

function formatPartnerStatus(status: "OPEN" | "CLOSED", isFull: boolean) {
  if (status === "OPEN" && isFull) {
    return "已满员，可候补";
  }
  return status === "OPEN" ? "招募中" : "已关闭";
}

function summarizeText(value: string, limit = 116) {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, limit).trim()}...`;
}

export function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const postId = params.id;
  const [data, setData] = useState<PartnerDetail | null>(null);
  const [types, setTypes] = useState<PartnerType[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const [editingPost, setEditingPost] = useState(false);
  const [editingTypeCode, setEditingTypeCode] = useState("");
  const [editingTitle, setEditingTitle] = useState("");
  const [editingContent, setEditingContent] = useState("");
  const [editingMeetingPoint, setEditingMeetingPoint] = useState("");
  const [editingScheduleText, setEditingScheduleText] = useState("");
  const [editingContactNote, setEditingContactNote] = useState("");
  const [editingMaxMembers, setEditingMaxMembers] = useState("");
  const [editingStatus, setEditingStatus] = useState<"OPEN" | "CLOSED">("OPEN");
  const [savingPost, setSavingPost] = useState(false);

  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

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
      const result = await requestApi<PartnerType[]>("/api/partners/types");
      setTypes(result);
    } catch {
      setTypes([]);
    }
  }, []);

  const load = useCallback(async () => {
    if (!postId) {
      return;
    }

    setLoading(true);
    clearFeedback();

    try {
      const detail = await requestApi<PartnerDetail>(`/api/partners/${postId}`);
      setData(detail);
      setEditingTypeCode(detail.type.code);
      setEditingTitle(detail.title);
      setEditingContent(detail.content);
      setEditingMeetingPoint(detail.meetingPoint ?? "");
      setEditingScheduleText(detail.scheduleText ?? "");
      setEditingContactNote(detail.contactNote ?? "");
      setEditingMaxMembers(detail.maxMembers ? String(detail.maxMembers) : "");
      setEditingStatus(detail.status);
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, [clearFeedback, postId, showError]);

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

  const canApply = useMemo(() => {
    if (!data || !viewerId) {
      return false;
    }

    if (viewerId === data.ownerId) {
      return false;
    }

    const applicationStatus = data.myApplication?.status ?? null;
    return data.status === "OPEN" && (applicationStatus === null || applicationStatus === "WITHDRAWN");
  }, [data, viewerId]);

  const canWithdraw = useMemo(() => {
    if (!data?.myApplication) {
      return false;
    }
    return ["PENDING", "WAITLIST", "ACCEPTED"].includes(data.myApplication.status);
  }, [data?.myApplication]);

  const ownerLabel = useMemo(
    () => data?.owner.name ?? data?.owner.email ?? "匿名用户",
    [data?.owner.email, data?.owner.name],
  );

  const resetEditor = () => {
    if (!data) {
      return;
    }

    setEditingPost(false);
    setEditingTypeCode(data.type.code);
    setEditingTitle(data.title);
    setEditingContent(data.content);
    setEditingMeetingPoint(data.meetingPoint ?? "");
    setEditingScheduleText(data.scheduleText ?? "");
    setEditingContactNote(data.contactNote ?? "");
    setEditingMaxMembers(data.maxMembers ? String(data.maxMembers) : "");
    setEditingStatus(data.status);
  };

  const onApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!postId || !data) {
      return;
    }

    setSubmitting(true);
    clearFeedback();

    try {
      await requestApi(`/api/partners/${postId}/applications`, {
        method: "POST",
        body: JSON.stringify({ message: message.trim() || undefined }),
      });
      setMessage("");
      showSuccess(
        data.isFull
          ? "申请已提交，当前会先进入候补队列。"
          : data.myApplication?.status === "WITHDRAWN"
            ? "申请已重新提交。"
            : "申请已提交。",
      );
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onWithdraw = async () => {
    if (!postId) {
      return;
    }

    setWithdrawing(true);
    clearFeedback();

    try {
      await requestApi(`/api/partners/${postId}/applications/me`, {
        method: "DELETE",
      });
      showSuccess("申请已撤回。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setWithdrawing(false);
    }
  };

  const onReview = async (applicationId: string, status: "ACCEPTED" | "REJECTED") => {
    if (!postId) {
      return;
    }

    setReviewingId(applicationId);
    clearFeedback();

    try {
      await requestApi(`/api/partners/${postId}/applications/${applicationId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      showSuccess(status === "ACCEPTED" ? "申请已通过。" : "申请已拒绝。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setReviewingId(null);
    }
  };

  const onSavePost = async () => {
    if (!postId) {
      return;
    }

    setSavingPost(true);
    clearFeedback();

    try {
      await requestApi(`/api/partners/${postId}`, {
        method: "PATCH",
        body: JSON.stringify({
          typeCode: editingTypeCode,
          title: editingTitle.trim(),
          content: editingContent.trim(),
          meetingPoint: editingMeetingPoint.trim() || null,
          scheduleText: editingScheduleText.trim() || null,
          contactNote: editingContactNote.trim() || null,
          maxMembers: editingMaxMembers.trim().length > 0 ? Number(editingMaxMembers) : null,
          status: editingStatus,
        }),
      });
      setEditingPost(false);
      showSuccess("需求已更新。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSavingPost(false);
    }
  };

  return (
    <main className="page-panel">
      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {loading && !data ? (
        <StatePanel
          variant="loading"
          title="正在加载搭子详情"
          description="正在读取招募信息、申请状态和当前用户权限。"
        />
      ) : null}

      {!loading && !data ? (
        <StatePanel
          variant="empty"
          title="未找到这条搭子需求"
          description="该需求可能已被删除，或你当前没有访问权限。"
          actionLabel="返回搭子列表"
          actionHref="/partners"
        />
      ) : null}

      {data ? (
        <>
          <DetailSpotlight
            eyebrow="搭子详情"
            title={data.title}
            description={summarizeText(data.content)}
            imageSrc={campusMedia.partnerDetail.imageSrc}
            imageAlt={campusMedia.partnerDetail.imageAlt}
            chips={[data.type.name, formatPartnerStatus(data.status, data.isFull), data.locationLabel, data.scheduleLabel]}
            stats={[
              { label: "已通过", value: data.acceptedCount },
              { label: "待处理", value: data.pendingCount },
              { label: "名额", value: data.maxMembers ?? "不限" },
            ]}
            actions={
              <>
                <Link href="/partners" className="inline-link">
                  <ArrowLeft size={16} strokeWidth={2.1} />
                  返回列表
                </Link>
                <button className="secondary" type="button" onClick={() => void load()} disabled={loading}>
                  <RefreshCw size={16} strokeWidth={2.1} />
                  {loading ? "刷新中..." : "刷新"}
                </button>
                {canEditPost ? (
                  <button className="secondary" type="button" onClick={() => setEditingPost(true)}>
                    <PenSquare size={16} strokeWidth={2.1} />
                    编辑需求
                  </button>
                ) : null}
              </>
            }
          />

          <section className="detail-page-grid">
            <div className="detail-main-stack">
              {editingPost ? (
                <section className="form-surface form-surface-muted">
                  <div className="form-surface-head">
                    <div>
                      <h2>编辑需求</h2>
                      <p className="meta">修改标题、节奏、地点和联系方式后，再统一保存。</p>
                    </div>
                  </div>

                  <div className="field-stack">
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
                  </div>

                  <div className="field-stack">
                    <label htmlFor="editTitle">标题</label>
                    <input
                      id="editTitle"
                      value={editingTitle}
                      onChange={(event) => setEditingTitle(event.target.value)}
                    />
                  </div>

                  <div className="field-stack">
                    <label htmlFor="editContent">正文</label>
                    <textarea
                      id="editContent"
                      value={editingContent}
                      onChange={(event) => setEditingContent(event.target.value)}
                    />
                  </div>

                  <div className="form-grid-2">
                    <div className="field-stack">
                      <label htmlFor="editMeetingPoint">集合地点</label>
                      <input
                        id="editMeetingPoint"
                        value={editingMeetingPoint}
                        onChange={(event) => setEditingMeetingPoint(event.target.value)}
                      />
                    </div>

                    <div className="field-stack">
                      <label htmlFor="editScheduleText">时间安排</label>
                      <input
                        id="editScheduleText"
                        value={editingScheduleText}
                        onChange={(event) => setEditingScheduleText(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field-stack">
                      <label htmlFor="editContactNote">联系说明</label>
                      <input
                        id="editContactNote"
                        value={editingContactNote}
                        onChange={(event) => setEditingContactNote(event.target.value)}
                      />
                    </div>

                    <div className="field-stack">
                      <label htmlFor="editMaxMembers">人数上限</label>
                      <input
                        id="editMaxMembers"
                        type="number"
                        min={1}
                        value={editingMaxMembers}
                        onChange={(event) => setEditingMaxMembers(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="field-stack">
                    <label htmlFor="editStatus">状态</label>
                    <select
                      id="editStatus"
                      value={editingStatus}
                      onChange={(event) => setEditingStatus(event.target.value as "OPEN" | "CLOSED")}
                    >
                      <option value="OPEN">招募中</option>
                      <option value="CLOSED">已关闭</option>
                    </select>
                  </div>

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
                    <button type="button" className="secondary" onClick={resetEditor}>
                      取消
                    </button>
                  </div>
                </section>
              ) : (
                <section className="detail-section-card">
                  <div className="detail-section-head">
                    <div>
                      <h2>招募说明</h2>
                      <p className="meta">
                        {ownerLabel} · {formatPartnerStatus(data.status, data.isFull)}
                      </p>
                    </div>
                    <span className="collection-badge">{data.type.name}</span>
                  </div>
                  <div className="detail-body">
                    <p className="detail-rich-text">{data.content}</p>
                  </div>
                </section>
              )}

              <AiPresenceBanner
                title="AI 可以帮你更快完成申请沟通"
                description="先生成一版更像真实同学沟通的申请备注，再决定是否提交。"
                bullets={["结合招募内容生成备注", "避免模板化申请", "突出时间匹配与合作方式"]}
                actionHref="/ai"
                actionLabel="打开 AI 助手"
              />

              {data.myApplication ? (
                <section className="detail-section-card">
                  <div className="detail-section-head">
                    <div>
                      <h2>我的申请状态</h2>
                      <p className="meta">
                        {formatApplicationStatus(data.myApplication.status)} · {formatDate(data.myApplication.createdAt)}
                      </p>
                    </div>
                  </div>
                  <p className="detail-rich-text">{data.myApplication.message ?? "你没有填写申请备注。"}</p>
                  {canWithdraw ? (
                    <div className="row">
                      <button type="button" className="secondary" onClick={onWithdraw} disabled={withdrawing}>
                        {withdrawing ? "撤回中..." : "撤回申请"}
                      </button>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {canApply ? (
                <>
                  <PartnerApplicationAssistant postId={data.id} currentMessage={message} onApplyDraft={setMessage} />

                  <form className="detail-composer-card" onSubmit={onApply}>
                    <div className="detail-section-head">
                      <div>
                        <h2>{data.myApplication?.status === "WITHDRAWN" ? "重新申请加入" : "申请加入"}</h2>
                        <p className="meta">
                          {data.isFull
                            ? "当前名额已满，提交后会先进入候补队列。"
                            : "建议补充你的时间安排、目标和配合方式。"}
                        </p>
                      </div>
                    </div>

                    <textarea
                      id="applicationMessage"
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="例如：我每周二和周四晚上都有空，可以稳定参与，也愿意按固定节奏推进。"
                    />

                    <div className="row">
                      <button type="submit" disabled={submitting}>
                        {submitting
                          ? "提交中..."
                          : data.myApplication?.status === "WITHDRAWN"
                            ? "重新提交申请"
                            : "申请加入"}
                      </button>
                    </div>
                  </form>
                </>
              ) : !data.myApplication ? (
                <StatePanel
                  variant="empty"
                  title="当前不能申请这条需求"
                  description={
                    !viewerId
                      ? "请先登录后再申请。"
                      : data.status !== "OPEN"
                        ? "该需求已关闭。"
                        : "你当前不满足申请条件。"
                  }
                />
              ) : null}

              {data.applications ? (
                <section className="detail-section-card">
                  <div className="detail-section-head">
                    <div>
                      <h2>收到的申请</h2>
                      <p className="meta">在这里集中处理待审核、候补和已完成的申请记录。</p>
                    </div>
                    <span className="collection-badge">{data.applications.length} 条申请</span>
                  </div>

                  {data.applications.length > 0 ? (
                    <div className="detail-answer-list">
                      {data.applications.map((item) => (
                        <article key={item.id} className="detail-answer-card">
                          <div className="detail-answer-header">
                            <div className="detail-answer-meta">
                              <strong>{item.applicant.name ?? item.applicant.email ?? "匿名用户"}</strong>
                              <span className="meta">{formatApplicationStatus(item.status)}</span>
                            </div>
                          </div>
                          <p className="detail-answer-content">{item.message ?? "对方没有填写备注。"}</p>
                          <p className="meta">
                            提交时间：{formatDate(item.createdAt)}
                            {item.reviewedAt ? ` · 处理时间：${formatDate(item.reviewedAt)}` : ""}
                          </p>
                          {item.status === "WAITLIST" ? (
                            <p className="meta">该申请当前处于候补队列，可在有空位时转为通过。</p>
                          ) : null}
                          {item.status === "PENDING" || item.status === "WAITLIST" ? (
                            <div className="row">
                              <button
                                type="button"
                                onClick={() => onReview(item.id, "ACCEPTED")}
                                disabled={reviewingId === item.id}
                              >
                                {reviewingId === item.id ? "处理中..." : item.status === "WAITLIST" ? "转为通过" : "接受"}
                              </button>
                              <button
                                type="button"
                                className="danger"
                                onClick={() => onReview(item.id, "REJECTED")}
                                disabled={reviewingId === item.id}
                              >
                                {reviewingId === item.id ? "处理中..." : "拒绝"}
                              </button>
                            </div>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <StatePanel
                      variant="empty"
                      title="当前还没有申请"
                      description="有人申请加入后，这里会展示完整的审核列表。"
                    />
                  )}
                </section>
              ) : null}
            </div>

            <aside className="detail-side-stack">
              <section className="detail-sidebar-card">
                <div className="dashboard-heading-with-icon">
                  <ClipboardList size={18} strokeWidth={2.1} />
                  <h3>招募速览</h3>
                </div>

                <div className="detail-progress-grid">
                  <article className="detail-progress-card">
                    <span>已通过</span>
                    <strong>{data.acceptedCount}</strong>
                  </article>
                  <article className="detail-progress-card">
                    <span>待处理</span>
                    <strong>{data.pendingCount}</strong>
                  </article>
                  <article className="detail-progress-card">
                    <span>候补</span>
                    <strong>{data.waitlistCount}</strong>
                  </article>
                  <article className="detail-progress-card">
                    <span>已拒绝</span>
                    <strong>{data.rejectedCount}</strong>
                  </article>
                </div>

                <div className="detail-mini-list">
                  <div className="detail-mini-item">
                    <span>发布者</span>
                    <strong>{ownerLabel}</strong>
                    <p>当前需求的原始发布账号。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>集合地点</span>
                    <strong>{data.locationLabel}</strong>
                    <p>用于判断线下碰头是否方便。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>时间安排</span>
                    <strong>{data.scheduleLabel}</strong>
                    <p>越明确，越容易筛出真正能长期配合的人。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>联系说明</span>
                    <strong>{data.contactLabel}</strong>
                    <p>建议先用站内信，再进入更深层沟通。</p>
                  </div>
                </div>
              </section>

              {data.acceptedMembers ? (
                <section className="detail-sidebar-card">
                  <div className="dashboard-heading-with-icon">
                    <UsersRound size={18} strokeWidth={2.1} />
                    <h3>已通过成员</h3>
                  </div>
                  {data.acceptedMembers.length > 0 ? (
                    <div className="detail-mini-list">
                      {data.acceptedMembers.map((item) => (
                        <div key={item.id} className="detail-mini-item">
                          <span>成员</span>
                          <strong>{item.applicant.name ?? item.applicant.email ?? "匿名用户"}</strong>
                          <p>{formatDate(item.createdAt)}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <StatePanel
                      variant="empty"
                      title="还没有已通过成员"
                      description="通过申请后，这里会展示已加入的成员。"
                    />
                  )}
                </section>
              ) : null}

              <section className="detail-sidebar-card">
                <div className="dashboard-heading-with-icon">
                  <UserRound size={18} strokeWidth={2.1} />
                  <h3>协作提示</h3>
                </div>
                <div className="detail-mini-list">
                  <div className="detail-mini-item">
                    <span>节奏</span>
                    <strong>先筛再沟通</strong>
                    <p>明确节奏和目标，能减少无效申请。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>状态</span>
                    <strong>{formatPartnerStatus(data.status, data.isFull)}</strong>
                    <p>名额已满时，系统仍允许继续进入候补。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>空余名额</span>
                    <strong>{data.remainingSlots === null ? "不限" : data.remainingSlots}</strong>
                    <p>用于快速判断是否还需要继续开放申请。</p>
                  </div>
                </div>
              </section>
            </aside>
          </section>
        </>
      ) : null}
    </main>
  );
}
