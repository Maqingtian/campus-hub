"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { useFeedback } from "@/components/common/use-feedback";

export function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const loginHref = useMemo(
    () => `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`,
    [callbackUrl],
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    if (!token) {
      showError("缺少重置令牌，请重新从邮件链接进入");
      return;
    }

    if (!password) {
      showError("请输入新密码");
      return;
    }

    if (password !== confirmPassword) {
      showError("两次输入的密码不一致");
      return;
    }

    setSubmitting(true);

    try {
      await requestApi<{ updatedAt: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token,
          password,
        }),
      });
      showSuccess("密码已重置，正在返回登录页...");
      setTimeout(() => {
        router.push(loginHref);
      }, 1200);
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
          <span className="hero-kicker">设置新密码</span>
          <h1>重置邮箱账号密码</h1>
          <p>设置完成后即可使用新密码登录，旧密码会立即失效。</p>
        </div>

        <div className="login-module-grid">
          <article className="login-module-card">
            <span className="feature-icon">
              <KeyRound size={18} strokeWidth={2.1} />
            </span>
            <div>
              <strong>密码要求</strong>
              <p>至少 8 位，必须包含字母和数字。</p>
            </div>
          </article>
          <article className="login-module-card">
            <span className="feature-icon">
              <ShieldCheck size={18} strokeWidth={2.1} />
            </span>
            <div>
              <strong>即时生效</strong>
              <p>重置成功后，当前链接会立即失效，避免重复使用。</p>
            </div>
          </article>
        </div>
      </section>

      <section className="auth-panel auth-panel-modern">
        <header className="auth-brand">
          <p className="auth-kicker">密码更新</p>
          <h2>设置新密码</h2>
          <p>请妥善保管新密码，重置链接只能使用一次。</p>
        </header>

        <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

        <form className="list" onSubmit={onSubmit}>
          <label htmlFor="reset-password-new">新密码</label>
          <input
            id="reset-password-new"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="至少 8 位，需包含字母和数字"
            autoComplete="new-password"
          />

          <label htmlFor="reset-password-confirm">确认新密码</label>
          <input
            id="reset-password-confirm"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="请再次输入新密码"
            autoComplete="new-password"
          />

          <div className="row">
            <button type="submit" disabled={submitting}>
              {submitting ? "提交中..." : "确认重置密码"}
            </button>
          </div>
        </form>

        <div className="row">
          <span className="meta">想返回登录？</span>
          <Link href={loginHref} className="inline-link">
            返回登录
          </Link>
        </div>
      </section>
    </main>
  );
}
