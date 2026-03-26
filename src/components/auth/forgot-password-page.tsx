"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { useFeedback } from "@/components/common/use-feedback";

export function ForgotPasswordPage() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const loginHref = useMemo(
    () => `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`,
    [callbackUrl],
  );
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    if (!email.trim()) {
      showError("请输入注册邮箱");
      return;
    }

    setSubmitting(true);

    try {
      await requestApi<{ accepted: boolean }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
        }),
      });
      showSuccess("如果该邮箱已注册，系统会向其发送密码重置邮件。");
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-layout">
      <section className="login-showcase">
        <div className="login-showcase-copy">
          <span className="hero-kicker">密码找回</span>
          <h1>通过邮箱重置密码</h1>
          <p>输入注册邮箱后，系统会将重置链接发送到你的邮箱。</p>
        </div>

        <div className="login-module-grid">
          <article className="login-module-card">
            <span className="feature-icon">
              <Mail size={18} strokeWidth={2.1} />
            </span>
            <div>
              <strong>邮件重置</strong>
              <p>密码重置链接默认 30 分钟有效，过期后需重新申请。</p>
            </div>
          </article>
          <article className="login-module-card">
            <span className="feature-icon">
              <ShieldCheck size={18} strokeWidth={2.1} />
            </span>
            <div>
              <strong>一次性令牌</strong>
              <p>重置链接使用一次性令牌，数据库仅保存令牌哈希。</p>
            </div>
          </article>
        </div>
      </section>

      <section className="auth-panel auth-panel-modern">
        <header className="auth-brand">
          <p className="auth-kicker">密码重置入口</p>
          <h2>发送重置邮件</h2>
          <p>仅对已启用邮箱密码登录的账号生效。GitHub-only 账号不会收到重置邮件。</p>
        </header>

        <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

        <form className="list" onSubmit={onSubmit}>
          <label htmlFor="forgot-password-email">注册邮箱</label>
          <input
            id="forgot-password-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="例如：student@example.com"
            autoComplete="email"
          />

          <div className="row">
            <button type="submit" disabled={submitting}>
              {submitting ? "发送中..." : "发送重置邮件"}
            </button>
          </div>
        </form>

        <section className="auth-note auth-note-modern">
          <div className="section-head section-head-compact">
            <div>
              <h3>注意事项</h3>
              <p className="meta">请使用注册时绑定的常用邮箱，重置链接会在短时间内保持有效。</p>
            </div>
            <span className="viewer-role viewer-role-admin-lite">
              <KeyRound size={14} strokeWidth={2.1} />
              安全恢复
            </span>
          </div>

          <div className="row">
            <span className="meta">记起密码了？</span>
            <Link href={loginHref} className="inline-link">
              返回登录
            </Link>
          </div>
        </section>
      </section>
    </main>
  );
}
