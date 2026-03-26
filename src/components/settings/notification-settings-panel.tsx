"use client";

import Link from "next/link";
import { ReactNode, useCallback, useEffect, useState } from "react";
import { BellRing, MailCheck, MailWarning } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";

type AccountSettings = {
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
};

type NotificationPreferenceKey = keyof AccountSettings["emailNotificationPreferences"];

type NotificationSettingsPanelProps = {
  id?: string;
  title: string;
  description: string;
  action?: ReactNode;
};

const notificationPreferenceItems: Array<{
  key: NotificationPreferenceKey;
  label: string;
}> = [
  { key: "question", label: "问答提醒" },
  { key: "activity", label: "活动提醒" },
  { key: "partner", label: "搭子提醒" },
  { key: "map", label: "地图提醒" },
  { key: "system", label: "系统提醒" },
];

function formatDeliveryMessage(result: { deliveryMode?: string | null; logPath?: string | null }) {
  if (result.deliveryMode === "smtp") {
    return "确认邮件已发出，请留意邮箱。";
  }

  if (result.deliveryMode === "log") {
    return "邮件请求已提交，请稍后再试。";
  }

  return "邮件请求已提交，请留意邮箱。";
}

export function NotificationSettingsPanel({
  id,
  title,
  description,
  action,
}: NotificationSettingsPanelProps) {
  const [accountSettings, setAccountSettings] = useState<AccountSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [sendingVerificationCode, setSendingVerificationCode] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoginRequired(false);

    try {
      const result = await requestApi<AccountSettings>("/api/me/settings");
      setAccountSettings(result);
    } catch (loadError) {
      const message = (loadError as Error).message;
      if (message.includes("未登录")) {
        setLoginRequired(true);
        setAccountSettings(null);
        return;
      }

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const applySettingsUpdate = async (
    overrides: Partial<Pick<AccountSettings, "emailNotificationsEnabled" | "emailNotificationPreferences">>,
  ) => {
    if (!accountSettings) {
      return;
    }

    setSubmitting(true);
    clearFeedback();

    try {
      const nextEmailNotificationsEnabled =
        overrides.emailNotificationsEnabled ?? accountSettings.emailNotificationsEnabled;
      const nextPreferences =
        overrides.emailNotificationPreferences ?? accountSettings.emailNotificationPreferences;

      const updatedSettings = await requestApi<AccountSettings>("/api/me/settings", {
        method: "PATCH",
        body: JSON.stringify({
          emailNotificationsEnabled: nextEmailNotificationsEnabled,
          questionEmailNotificationsEnabled: nextPreferences.question,
          activityEmailNotificationsEnabled: nextPreferences.activity,
          partnerEmailNotificationsEnabled: nextPreferences.partner,
          mapEmailNotificationsEnabled: nextPreferences.map,
          systemEmailNotificationsEnabled: nextPreferences.system,
        }),
      });

      setAccountSettings(updatedSettings);
      showSuccess("通知设置已更新。");
    } catch (updateError) {
      showError((updateError as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onToggleEmailNotifications = async (nextValue: boolean) => {
    await applySettingsUpdate({
      emailNotificationsEnabled: nextValue,
    });
  };

  const onToggleNotificationType = async (key: NotificationPreferenceKey, value: boolean) => {
    if (!accountSettings) {
      return;
    }

    await applySettingsUpdate({
      emailNotificationPreferences: {
        ...accountSettings.emailNotificationPreferences,
        [key]: value,
      },
    });
  };

  const onSendVerificationCode = async () => {
    setSendingVerificationCode(true);
    clearFeedback();

    try {
      const result = await requestApi<{
        accepted: boolean;
        alreadyVerified: boolean;
        deliveryMode: string | null;
        logPath: string | null;
      }>("/api/me/email/verification-code", {
        method: "POST",
      });

      if (result.alreadyVerified) {
        showSuccess("当前邮箱已经确认。");
      } else {
        showSuccess(`确认邮件已发送。${formatDeliveryMessage(result)}`);
      }
    } catch (sendError) {
      showError((sendError as Error).message);
    } finally {
      setSendingVerificationCode(false);
    }
  };

  const onVerifyEmail = async () => {
    if (!verificationCode.trim()) {
      showError("请输入 6 位确认码。");
      return;
    }

    setVerifyingEmail(true);
    clearFeedback();

    try {
      const result = await requestApi<{ verified: boolean; emailVerifiedAt: string }>("/api/me/email/verify", {
        method: "POST",
        body: JSON.stringify({
          code: verificationCode.trim(),
        }),
      });

      setAccountSettings((current) =>
        current
          ? {
              ...current,
              emailVerifiedAt: result.emailVerifiedAt,
            }
          : current,
      );
      setVerificationCode("");
      showSuccess("邮箱确认完成，后续提醒会发送到这个邮箱。");
    } catch (verifyError) {
      showError((verifyError as Error).message);
    } finally {
      setVerifyingEmail(false);
    }
  };

  return (
    <section className="list page-section" id={id}>
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          <p className="meta">{description}</p>
        </div>
        {action}
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {loading && (
        <StatePanel
          variant="loading"
          title="正在加载通知设置"
          description="正在同步邮箱状态和提醒偏好。"
        />
      )}

      {!loading && loginRequired && (
        <StatePanel
          variant="forbidden"
          title="登录后可设置通知偏好"
          description="登录后可以管理邮箱、提醒和分类订阅。"
          actionLabel="前往登录"
          actionHref="/login?callbackUrl=/settings/notifications"
        />
      )}

      {!loading && !loginRequired && error && (
        <StatePanel
          variant="error"
          title="通知设置加载失败"
          description={error}
          actions={
            <button className="secondary" type="button" onClick={() => void load()}>
              重新加载
            </button>
          }
        />
      )}

      {!loading && !loginRequired && !error && accountSettings && (
        <div className="workspace-grid">
          <article className="card workspace-card">
            <div className="section-head section-head-compact">
              <div>
                <h3>邮箱状态</h3>
                <p className="meta">先把邮箱确认好，提醒和找回密码都会更顺畅。</p>
              </div>
              <span
                className={
                  accountSettings.emailVerifiedAt
                    ? "viewer-role viewer-role-admin-lite"
                    : "viewer-role viewer-role-neutral"
                }
              >
                {accountSettings.emailVerifiedAt ? <MailCheck size={14} strokeWidth={2.1} /> : <MailWarning size={14} strokeWidth={2.1} />}
                {accountSettings.emailVerifiedAt ? "已确认" : "待确认"}
              </span>
            </div>

            <div className="dashboard-line">
              <strong>{accountSettings.name ?? "未命名账号"}</strong>
              <p className="meta">接收邮箱：{accountSettings.email ?? "当前账号未绑定邮箱"}</p>
            </div>

            {accountSettings.email ? (
              <div className="list">
                {!accountSettings.emailVerifiedAt && (
                  <>
                    <div className="row">
                      <button
                        type="button"
                        className="secondary"
                        onClick={onSendVerificationCode}
                        disabled={sendingVerificationCode}
                      >
                        {sendingVerificationCode ? "发送中..." : "发送确认码"}
                      </button>
                    </div>
                    <label htmlFor="email-verification-code">邮箱确认码</label>
                    <input
                      id="email-verification-code"
                      value={verificationCode}
                      onChange={(event) => setVerificationCode(event.target.value)}
                      placeholder="请输入 6 位数字确认码"
                      inputMode="numeric"
                    />
                    <div className="row">
                      <button type="button" onClick={onVerifyEmail} disabled={verifyingEmail}>
                        {verifyingEmail ? "确认中..." : "完成邮箱确认"}
                      </button>
                    </div>
                  </>
                )}

                {accountSettings.emailVerifiedAt && (
                  <p className="meta">邮箱已确认，后续提醒会直接发到这里。</p>
                )}
              </div>
            ) : (
              <StatePanel
                variant="empty"
                title="当前账号还没有绑定邮箱"
                description="绑定邮箱后，才能接收提醒邮件和找回密码邮件。"
                actions={
                  <>
                    <Link href="/register">创建邮箱账号</Link>
                    <Link href="/me#account-settings">前往账号设置</Link>
                  </>
                }
              />
            )}
          </article>

          <article className="card workspace-card">
            <div className="section-head section-head-compact">
              <div>
                <h3>邮件提醒</h3>
                <p className="meta">总开关关闭后，站内提醒不会再同步到邮箱。</p>
              </div>
              <span className="viewer-role viewer-role-neutral">
                <BellRing size={14} strokeWidth={2.1} />
                {accountSettings.email ? "已绑定邮箱" : "未绑定邮箱"}
              </span>
            </div>
            <div className="dashboard-line">
              <strong>提醒同步</strong>
              <p className="meta">
                {accountSettings.emailNotificationsEnabled ? "当前已开启" : "当前已关闭"}，不会影响找回密码和账号确认邮件。
              </p>
            </div>
            <div className="list">
              <label htmlFor="email-notification-select">提醒同步方式</label>
              <select
                id="email-notification-select"
                value={accountSettings.emailNotificationsEnabled ? "enabled" : "disabled"}
                onChange={(event) => onToggleEmailNotifications(event.target.value === "enabled")}
                disabled={submitting || !accountSettings.email}
              >
                <option value="enabled">同步站内提醒到邮箱</option>
                <option value="disabled">只保留站内提醒</option>
              </select>
            </div>
          </article>

          <article className="card workspace-card">
            <div className="section-head section-head-compact">
              <div>
                <h3>分类订阅</h3>
                <p className="meta">按内容类型决定哪些提醒值得同步到邮箱。</p>
              </div>
            </div>
            <div className="list">
              {notificationPreferenceItems.map((item) => (
                <label className="settings-option" htmlFor={`notify-${item.key}`} key={item.key}>
                  <input
                    id={`notify-${item.key}`}
                    type="checkbox"
                    checked={accountSettings.emailNotificationPreferences[item.key]}
                    onChange={(event) => onToggleNotificationType(item.key, event.target.checked)}
                    disabled={submitting || !accountSettings.email}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
              <p className="meta">一般保留问答、活动和搭子提醒会更实用。</p>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
