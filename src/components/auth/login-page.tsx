"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { useFeedback } from "@/components/common/use-feedback";

type LoginPageProps = {
  testAccounts: Array<{
    name: string;
    email: string;
    isAdmin: boolean;
  }>;
};

function mapSignInError(error: string | null) {
  if (!error) {
    return null;
  }

  if (error.includes("CredentialsSignin")) {
    return "账号或密码错误，请检查后重试";
  }

  if (error.includes("AccessDenied")) {
    return "登录被拒绝，请联系管理员";
  }

  return "登录失败，请稍后重试";
}

export function LoginPage({ testAccounts }: LoginPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [oauthSubmitting, setOauthSubmitting] = useState(false);

  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const queryErrorText = useMemo(() => mapSignInError(searchParams.get("error")), [searchParams]);

  const onSignInWithGithub = async () => {
    setOauthSubmitting(true);
    clearFeedback();

    try {
      await signIn("github", { callbackUrl });
    } finally {
      setOauthSubmitting(false);
    }
  };

  const onSignInWithCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      showError("请输入邮箱和密码");
      return;
    }

    setSubmitting(true);
    clearFeedback();

    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        callbackUrl,
        redirect: false,
      });

      if (!result) {
        showError("登录失败，请稍后重试");
        return;
      }

      if (result.error) {
        showError(mapSignInError(result.error) ?? "登录失败，请稍后重试");
        return;
      }

      showSuccess("登录成功，正在跳转...");
      router.push(result.url ?? callbackUrl);
      router.refresh();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <header className="auth-brand">
          <p className="auth-kicker">Campus Hub</p>
          <h1>登录校园互动平台</h1>
          <p>支持 GitHub 登录与测试账号登录。登录后可使用问答、活动、搭子、地图与通知等全部功能。</p>
        </header>

        {queryErrorText && <FeedbackBanner type="error" message={queryErrorText} />}
        <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

        <div className="auth-actions">
          <button type="button" onClick={onSignInWithGithub} disabled={oauthSubmitting}>
            {oauthSubmitting ? "跳转中..." : "使用 GitHub 登录"}
          </button>
        </div>

        <div className="auth-divider">
          <span>或使用测试账号</span>
        </div>

        <form className="list" onSubmit={onSignInWithCredentials}>
          <label htmlFor="email">邮箱</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="例如：student1@local.test"
            autoComplete="username"
          />

          <label htmlFor="password">密码</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="请输入测试密码"
            autoComplete="current-password"
          />

          <div className="row">
            <button type="submit" disabled={submitting}>
              {submitting ? "登录中..." : "使用测试账号登录"}
            </button>
          </div>
        </form>

        <section className="auth-note">
          <h2>可用测试账号</h2>
          {testAccounts.map((item) => (
            <article key={item.email} className="card">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{item.name}</strong>
                <span className={item.isAdmin ? "meta auth-role-tag admin" : "meta auth-role-tag user"}>
                  {item.isAdmin ? "ADMIN" : "USER"}
                </span>
              </div>
              <p className="meta">邮箱：{item.email}</p>
              <p className="meta">
                密码：见 `.env` 中对应
                {item.isAdmin ? " `TEST_ADMIN_PASSWORD`" : " `TEST_USER_*_PASSWORD`"}
              </p>
            </article>
          ))}
          {testAccounts.length === 0 && <p className="meta">当前未配置测试账号，请检查 `.env`。</p>}
        </section>
      </section>
    </main>
  );
}
