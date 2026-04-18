"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing,
  CalendarRange,
  ClipboardList,
  KeyRound,
  MapPinned,
  MessageSquareText,
  UsersRound,
} from "lucide-react";
import { AiPresenceBanner } from "@/components/ai/ai-presence-banner";
import { WorkspaceBriefCard } from "@/components/ai/workspace-brief-card";
import { formatDate, requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { SceneShowcase } from "@/components/common/scene-showcase";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { campusMedia } from "@/constants/campus-media";

type WorkspacePageProps = {
  initialLoggedIn: boolean;
};

type WorkspaceResponse = {
  accountSettings: {
    id: string;
    name: string | null;
    email: string | null;
    emailVerifiedAt: string | null;
    role: "USER" | "ADMIN";
    emailNotificationsEnabled: boolean;
    emailNotificationPreferences: {
      question: boolean;
      activity: boolean;
      partner: boolean;
      map: boolean;
      system: boolean;
    };
    hasPasswordLogin: boolean;
    passwordUpdatedAt: string | null;
    createdAt: string;
  } | null;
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
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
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

type AccountSettings = NonNullable<WorkspaceResponse["accountSettings"]>;

function formatApplyStatus(status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN") {
  if (status === "PENDING") {
    return "待处理";
  }
  if (status === "ACCEPTED") {
    return "已通过";
  }
  if (status === "WITHDRAWN") {
    return "已撤回";
  }
  return "已拒绝";
}

function formatPartnerPostStatus(status: "OPEN" | "CLOSED") {
  return status === "OPEN" ? "招募中" : "已关闭";
}

function formatRegistrationStatus(status: "REGISTERED" | "CANCELED") {
  return status === "REGISTERED" ? "已报名" : "已取消";
}

function formatVisibility(isHidden: boolean) {
  return isHidden ? "已隐藏" : "可见";
}

function formatRole(role: "USER" | "ADMIN") {
  return role === "ADMIN" ? "管理员" : "普通用户";
}

function formatLocationType(type: "MAP_POINT" | "CANTEEN_WINDOW") {
  return type === "MAP_POINT" ? "地图点位" : "食堂窗口";
}

export function WorkspacePage({ initialLoggedIn }: WorkspacePageProps) {
  const [data, setData] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const load = useCallback(async () => {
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
        return;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialLoggedIn) {
      setLoginRequired(true);
      return;
    }

    load().catch(() => undefined);
  }, [initialLoggedIn, load]);

  const summaryCards = useMemo(
    () =>
      data
        ? [
            {
              title: "我的问题",
              value: data.myQuestions.length,
              description: "继续看自己发过的问题和收到的回答。",
              icon: MessageSquareText,
            },
            {
              title: "我组织的活动",
              value: data.myOrganizedActivities.length,
              description: "查看报名和可见性变化。",
              icon: CalendarRange,
            },
            {
              title: "搭子申请",
              value: data.myPartnerApplications.length,
              description: "看看自己申请过的需求现在到哪一步。",
              icon: UsersRound,
            },
            {
              title: "我的地点",
              value: data.myMapPlaces.length,
              description: "自己添加的地图标记都在这里。",
              icon: MapPinned,
            },
          ]
        : [],
    [data],
  );

  const accountSettings = data?.accountSettings ?? null;

  const onSubmitPassword = async () => {
    if (!data?.accountSettings) {
      return;
    }

    clearFeedback();

    if (!newPassword) {
      showError("请输入新密码");
      return;
    }

    if (newPassword.length < 8) {
      showError("新密码至少需要 8 位");
      return;
    }

    if (newPassword !== confirmPassword) {
      showError("两次输入的新密码不一致");
      return;
    }

    if (data.accountSettings.hasPasswordLogin && !currentPassword) {
      showError("请输入当前密码");
      return;
    }

    setPasswordSubmitting(true);

    try {
      await requestApi<{ updatedAt: string; hasPasswordLogin: boolean }>("/api/me/password", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword: currentPassword || undefined,
          newPassword,
        }),
      });

      const refreshedSettings = await requestApi<AccountSettings>("/api/me/settings");
      setData((current) =>
        current
          ? {
              ...current,
              accountSettings: refreshedSettings,
            }
          : current,
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showSuccess(data.accountSettings.hasPasswordLogin ? "密码已更新" : "邮箱密码已设置，可直接使用邮箱登录");
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setPasswordSubmitting(false);
    }
  };

  return (
    <main className="page-panel workspace-page">
      <section className="hero-banner hero-banner-compact">
        <div className="hero-copy">
          <span className="hero-kicker">我的空间</span>
          <h1 className="page-title">我的工作台</h1>
          <p className="page-subtitle">问题、活动、申请和账号设置都在这里。</p>
          <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />
        </div>
        <div className="hero-side-card">
          <div className="hero-side-head">
            <ClipboardList size={18} strokeWidth={2.1} />
            <span>常用操作</span>
          </div>
          <div className="hero-action-grid">
            <Link href="/questions/new" className="hero-action-card">
              <MessageSquareText size={18} strokeWidth={2.1} />
              <div>
                <strong>继续提问</strong>
                <p>去发新的问题</p>
              </div>
            </Link>
            <Link href="/partners/new" className="hero-action-card">
              <UsersRound size={18} strokeWidth={2.1} />
              <div>
                <strong>发布搭子</strong>
                <p>去发新的招募</p>
              </div>
            </Link>
          </div>
          <button className="secondary" type="button" onClick={() => void load()} disabled={loading}>
            {loading ? "刷新中..." : "刷新工作台"}
          </button>
        </div>
      </section>

      <SceneShowcase
        eyebrow="个人中心"
        title="和我有关的记录"
        description="问题、活动、申请和通知设置都集中在这里。"
        imageSrc={campusMedia.workspaceScene.imageSrc}
        imageAlt={campusMedia.workspaceScene.imageAlt}
        chips={["账号安全", "个人待办", "活动和搭子", "AI 简报"]}
        stats={[
          { label: "我的问题", value: data?.myQuestions.length ?? 0, note: "看看回答和讨论进展。" },
          { label: "我组织的活动", value: data?.myOrganizedActivities.length ?? 0, note: "报名和可见性变化都在这。" },
          { label: "搭子申请", value: data?.myPartnerApplications.length ?? 0, note: "自己的申请状态会直接显示。" },
        ]}
      />

      {loading && !data && (
        <StatePanel variant="loading" title="正在加载工作台" description="正在读取你最近的记录。" />
      )}

      {loginRequired && !data && (
        <StatePanel
          variant="forbidden"
          title="登录后可访问工作台"
          description="登录后可以查看你的问题、活动、搭子申请和地图地点记录。"
          actionLabel="前往登录"
          actionHref="/login?callbackUrl=/me"
        />
      )}

      {!loading && !data && error && (
        <StatePanel
          variant="error"
          title="工作台加载失败"
          description={error}
          actions={
            <button className="secondary" type="button" onClick={() => void load()}>
              重试加载
            </button>
          }
        />
      )}

      {data && (
        <>
          <section className="dashboard-grid-two">
            <WorkspaceBriefCard />
            <AiPresenceBanner
              title="今天先处理什么"
              description="待办、申请和报名可以先整理成一份顺序。"
              bullets={["整理待办", "列出顺序", "少翻几页"]}
              actionHref="/ai"
              actionLabel="打开 AI 助手"
            />
          </section>

          <section className="list page-section">
            <div className="section-head">
              <div>
                <h2>个人摘要</h2>
                <p className="meta">这里列的是和你有关的记录。</p>
              </div>
            </div>
            <div className="feature-grid">
              {summaryCards.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="feature-card feature-card-static">
                    <span className="feature-icon">
                      <Icon size={18} strokeWidth={2.1} />
                    </span>
                    <div className="feature-copy">
                      <p className="meta">{item.title}</p>
                      <strong>{item.value}</strong>
                      <p>{item.description}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="workspace-grid">
            <article className="card workspace-card" id="account-settings">
              <div className="section-head section-head-compact">
                <div>
                  <h3>账号与安全</h3>
                  <p className="meta">查看通知偏好，并管理邮箱密码登录。</p>
                </div>
                <span className="viewer-role viewer-role-neutral">
                  <BellRing size={14} strokeWidth={2.1} />
                  账号安全
                </span>
              </div>
              {accountSettings ? (
                <>
                  <div className="dashboard-line">
                    <strong>{accountSettings.name ?? "未命名账号"}</strong>
                    <p className="meta">
                      邮箱：{accountSettings.email ?? "当前账号未绑定邮箱"} | 角色：{formatRole(accountSettings.role)}
                    </p>
                  </div>
                  <div className="dashboard-line">
                    <strong>邮箱状态</strong>
                    <p className="meta">
                      {accountSettings.email
                        ? accountSettings.emailVerifiedAt
                          ? `已确认 | ${formatDate(accountSettings.emailVerifiedAt)}`
                          : "待确认 | 可前往通知设置完成邮箱确认"
                        : "未绑定邮箱"}
                    </p>
                  </div>
                  <div className="dashboard-line">
                    <strong>密码登录</strong>
                    <p className="meta">
                      {accountSettings.hasPasswordLogin
                        ? `已启用 | 最近更新：${accountSettings.passwordUpdatedAt ? formatDate(accountSettings.passwordUpdatedAt) : "未记录"}`
                        : "未启用，目前仅支持第三方登录"}
                    </p>
                  </div>
                  <div className="dashboard-line">
                    <strong>通知偏好</strong>
                    <p className="meta">
                      {accountSettings.emailNotificationsEnabled ? "邮件同步已开启" : "邮件同步已关闭"} | 已启用分类：
                      {Object.values(accountSettings.emailNotificationPreferences).filter(Boolean).length}
                      /5
                    </p>
                  </div>
                  <div className="row">
                    <Link href="/settings/notifications" className="inline-link">
                      <BellRing size={16} strokeWidth={2.1} />
                      管理通知设置
                    </Link>
                  </div>
                  <div className="list">
                    <label htmlFor="current-password">
                      {accountSettings.hasPasswordLogin ? "当前密码" : "为当前账号设置邮箱密码"}
                    </label>
                    {accountSettings.hasPasswordLogin ? (
                      <input
                        id="current-password"
                        type="password"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                        placeholder="请输入当前密码"
                        autoComplete="current-password"
                      />
                    ) : (
                      <p className="meta">当前账号还没有启用邮箱密码登录。设置密码后，可直接用邮箱登录。</p>
                    )}

                    <label htmlFor="new-password">新密码</label>
                    <input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="至少 8 位，需包含字母和数字"
                      autoComplete="new-password"
                    />

                    <label htmlFor="confirm-password">确认新密码</label>
                    <input
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="请再次输入新密码"
                      autoComplete="new-password"
                    />

                    <div className="row">
                      <button type="button" onClick={onSubmitPassword} disabled={passwordSubmitting || !accountSettings.email}>
                        {passwordSubmitting ? "提交中..." : accountSettings.hasPasswordLogin ? "更新密码" : "设置邮箱密码"}
                      </button>
                    </div>
                  </div>
                  <div className="row">
                    <Link href="/forgot-password" className="inline-link">
                      <KeyRound size={16} strokeWidth={2.1} />
                      忘记密码
                    </Link>
                  </div>
                </>
              ) : (
                <StatePanel variant="empty" title="账号设置暂不可用" description="当前未读取到账号设置，请刷新页面后重试。" />
              )}
            </article>

            <article className="card workspace-card">
              <div className="section-head section-head-compact">
                <div>
                  <h3>我发布的问题</h3>
                  <p className="meta">最近 5 条。</p>
                </div>
                <Link href="/questions/new">继续提问</Link>
              </div>
              {data.myQuestions.map((item) => (
                <div key={item.id} className="dashboard-line">
                  <Link href={`/questions/${item.id}`}>{item.title}</Link>
                  <p className="meta">回答 {item.answerCount} 条 | {formatDate(item.createdAt)}</p>
                </div>
              ))}
              {data.myQuestions.length === 0 && (
                <StatePanel
                  variant="empty"
                  title="还没有发布问题"
                  description="发出第一条问题后，这里就会显示出来。"
                  actionLabel="去发布问题"
                  actionHref="/questions/new"
                />
              )}
            </article>

            <article className="card workspace-card">
              <div className="section-head section-head-compact">
                <div>
                  <h3>我组织的活动</h3>
                  <p className="meta">查看报名和可见性变化。</p>
                </div>
                <Link href="/activities/new">发布活动</Link>
              </div>
              {data.myOrganizedActivities.map((item) => (
                <div key={item.id} className="dashboard-line">
                  <strong>{item.title}</strong>
                  <p className="meta">
                    {formatDate(item.startAt)} - {formatDate(item.endAt)} | {formatVisibility(item.isHidden)}
                  </p>
                </div>
              ))}
              {data.myOrganizedActivities.length === 0 && (
                <StatePanel
                  variant="empty"
                  title="还没有发布活动"
                  description="创建一个活动后，这里会显示报名和可见性变化。"
                  actionLabel="去发布活动"
                  actionHref="/activities/new"
                />
              )}
            </article>

            <article className="card workspace-card">
              <div className="section-head section-head-compact">
                <div>
                  <h3>我报名的活动</h3>
                  <p className="meta">看看自己报过哪些活动。</p>
                </div>
                <Link href="/activities">浏览活动</Link>
              </div>
              {data.myRegisteredActivities.map((item) => (
                <div key={item.id} className="dashboard-line">
                  <strong>{item.activity.title}</strong>
                  <p className="meta">
                    状态：{formatRegistrationStatus(item.status)} | 更新时间：{formatDate(item.updatedAt)} | 活动开始：{formatDate(item.activity.startAt)}
                  </p>
                </div>
              ))}
              {data.myRegisteredActivities.length === 0 && (
                <StatePanel
                  variant="empty"
                  title="还没有报名活动"
                  description="到活动列表报名一个活动后，这里会同步显示状态。"
                  actionLabel="去活动页"
                  actionHref="/activities"
                />
              )}
            </article>

            <article className="card workspace-card">
              <div className="section-head section-head-compact">
                <div>
                  <h3>我发布的搭子需求</h3>
                  <p className="meta">查看申请量和招募状态。</p>
                </div>
                <Link href="/partners/new">发布搭子</Link>
              </div>
              {data.myPartnerPosts.map((item) => (
                <div key={item.id} className="dashboard-line">
                  <Link href={`/partners/${item.id}`}>{item.title}</Link>
                  <p className="meta">
                    {item.type.name} | {formatPartnerPostStatus(item.status)} | 待处理 {item.pendingCount} | 已通过 {item.acceptedCount} | 已拒绝 {item.rejectedCount}
                    {item.maxMembers ? ` | 上限 ${item.maxMembers}` : ""}
                  </p>
                </div>
              ))}
              {data.myPartnerPosts.length === 0 && (
                <StatePanel
                  variant="empty"
                  title="还没有发布搭子需求"
                  description="发出第一条需求后，这里就会留下申请记录。"
                  actionLabel="去发布搭子"
                  actionHref="/partners/new"
                />
              )}
            </article>

            <article className="card workspace-card">
              <div className="section-head section-head-compact">
                <div>
                  <h3>我发出的搭子申请</h3>
                  <p className="meta">申请到了哪一步，这里会直接显示。</p>
                </div>
                <Link href="/partners">查看需求</Link>
              </div>
              {data.myPartnerApplications.map((item) => (
                <div key={item.id} className="dashboard-line">
                  <Link href={`/partners/${item.post.id}`}>{item.post.title}</Link>
                  <p className="meta">
                    状态：{formatApplyStatus(item.status)} | 发布者：{item.post.owner.name ?? item.post.owner.email ?? "匿名"} | {formatDate(item.createdAt)}
                  </p>
                </div>
              ))}
              {data.myPartnerApplications.length === 0 && (
                <StatePanel
                  variant="empty"
                  title="还没有发出搭子申请"
                  description="去搭子列表挑一个合适的需求后，这里会显示申请状态。"
                  actionLabel="去搭子列表"
                  actionHref="/partners"
                />
              )}
            </article>

            <article className="card workspace-card">
              <div className="section-head section-head-compact">
                <div>
                  <h3>我添加的地图地点</h3>
                  <p className="meta">地图点位和食堂窗口都会显示在这里。</p>
                </div>
                <Link href="/map">继续标记</Link>
              </div>
              {data.myMapPlaces.map((item) => (
                <div key={item.id} className="dashboard-line">
                  <strong>{item.title}</strong>
                  <p className="meta">
                    {item.category.name} | {formatLocationType(item.locationType)} | {item.locationLabel} | {formatDate(item.createdAt)}
                  </p>
                </div>
              ))}
              {data.myMapPlaces.length === 0 && (
                <StatePanel
                  variant="empty"
                  title="还没有添加地图地点"
                  description="在校园地图里添加地点后，这里会显示出来。"
                  actionLabel="前往校园地图"
                  actionHref="/map"
                />
              )}
            </article>
          </section>
        </>
      )}
    </main>
  );
}
