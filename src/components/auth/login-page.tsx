"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { signIn } from "next-auth/react";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { useFeedback } from "@/components/common/use-feedback";
import { campusMedia } from "@/constants/campus-media";

type LoginPageProps = {
  testAccounts: Array<{
    name: string;
    email: string;
    password: string;
    isAdmin: boolean;
    emailVerified: boolean;
    hasPasswordLogin: boolean;
  }>;
};

function mapSignInError(error: string | null) {
  if (!error) {
    return null;
  }

  if (error.includes("CredentialsSignin")) {
    return "邮箱或密码不对，再试一次。";
  }

  if (error.includes("AccessDenied")) {
    return "当前账号暂时无法登录。";
  }

  return "登录失败，请稍后再试。";
}

function getRoleLabel(isAdmin: boolean) {
  return isAdmin ? "管理账号" : "普通账号";
}

export function LoginPage({ testAccounts }: LoginPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [oauthSubmitting, setOauthSubmitting] = useState(false);

  const { feedback, showError, showSuccess, showInfo, clearFeedback } = useFeedback();
  const visibleAccounts = useMemo(() => testAccounts.filter((item) => !item.isAdmin), [testAccounts]);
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
      showError("先填写邮箱和密码。");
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
        showError("登录失败，请稍后再试。");
        return;
      }

      if (result.error) {
        showError(mapSignInError(result.error) ?? "登录失败，请稍后再试。");
        return;
      }

      showSuccess("登录成功，正在进入社区。");
      router.push(result.url ?? callbackUrl);
      router.refresh();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onUseAccount = (account: LoginPageProps["testAccounts"][number]) => {
    setEmail(account.email);
    setPassword(account.password);
    clearFeedback();
    showInfo(`已填入 ${account.name} 的登录信息。`);
  };

  return (
    <main className="login-minimal-shell">
      <section className="login-minimal-stage">
        <aside className="login-minimal-intro">
          <div className="login-minimal-copy">
            <span className="hero-kicker">Campus Hub</span>
            <h1>登录后，继续你的校园日常</h1>
            <p>问题、活动、搭子、地图和通知都会跟着你的账号接起来。</p>
          </div>

          <div className="login-minimal-points">
            <article className="login-minimal-point">
              <Mail size={16} strokeWidth={2.1} />
              <div>
                <strong>一个邮箱就够了</strong>
                <p>找回密码、接收提醒和账号确认都用同一个邮箱。</p>
              </div>
            </article>
            <article className="login-minimal-point">
              <Sparkles size={16} strokeWidth={2.1} />
              <div>
                <strong>AI 助手随时在</strong>
                <p>登录后可以直接接住问答、活动和搭子里的智能建议。</p>
              </div>
            </article>
            <article className="login-minimal-point">
              <KeyRound size={16} strokeWidth={2.1} />
              <div>
                <strong>进入后立刻可用</strong>
                <p>通知、工作台和个人记录会自动回到你上次停下来的地方。</p>
              </div>
            </article>
          </div>

          <div className="login-minimal-visual">
            <div className="login-minimal-visual-frame">
              <Image
                src={campusMedia.loginHero.imageSrc}
                alt={campusMedia.loginHero.imageAlt}
                fill
                unoptimized
                sizes="(max-width: 980px) 100vw, 40vw"
                className="login-minimal-image"
              />
            </div>
            <div className="login-minimal-metrics">
              <div>
                <span>核心入口</span>
                <strong>5</strong>
              </div>
              <div>
                <span>登录方式</span>
                <strong>2</strong>
              </div>
              <div>
                <span>进入后</span>
                <strong>继续使用</strong>
              </div>
            </div>
          </div>
        </aside>

        <section className="login-minimal-panel">
          <header className="login-minimal-panel-head">
            <p className="auth-kicker">统一登录入口</p>
            <h2>登录 Campus Hub</h2>
            <p>用你常用的方式登录，继续查看通知、内容和协作记录。</p>
          </header>

          {queryErrorText && <FeedbackBanner type="error" message={queryErrorText} />}
          <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

          <div className="login-minimal-actions">
            <button type="button" onClick={onSignInWithGithub} disabled={oauthSubmitting}>
              {oauthSubmitting ? "跳转中..." : "使用 GitHub 登录"}
            </button>
          </div>

          <div className="auth-divider">
            <span>或使用邮箱密码登录</span>
          </div>

          <form className="list" onSubmit={onSignInWithCredentials}>
            <label htmlFor="email">邮箱</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              autoComplete="username"
            />

            <label htmlFor="password">密码</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
            />

            <button type="submit" disabled={submitting}>
              {submitting ? "登录中..." : "登录"}
            </button>

            <div className="login-minimal-links">
              <Link className="inline-link" href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
                邮箱注册
              </Link>
              <Link className="inline-link" href={`/forgot-password?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
                忘记密码
              </Link>
            </div>
          </form>

          {visibleAccounts.length > 0 ? (
            <section className="login-minimal-accounts">
              <div className="section-head section-head-compact">
                <div>
                  <h3>开发环境快捷入口</h3>
                  <p className="meta">仅在显式开启时显示，不会出现在正式交付环境中。</p>
                </div>
                <span className="viewer-role viewer-role-admin-lite">
                  <ShieldCheck size={14} strokeWidth={2.1} />
                  调试可见
                </span>
              </div>

              <div className="login-minimal-account-list">
                {visibleAccounts.map((item) => (
                  <button
                    key={item.email}
                    className="login-minimal-account"
                    type="button"
                    onClick={() => onUseAccount(item)}
                  >
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.email}</p>
                    </div>
                    <span>{getRoleLabel(item.isAdmin)}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </section>
      </section>
    </main>
  );
}
