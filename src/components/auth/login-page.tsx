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
  return isAdmin ? "管理员" : "普通用户";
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

      showSuccess("登录成功，正在进入页面。");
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
            <h1>登录后可看通知和记录</h1>
            <p>问题、活动、搭子、地图和通知都会跟着你的账号保留下来。</p>
          </div>

          <div className="login-minimal-points">
            <article className="login-minimal-point">
              <Mail size={16} strokeWidth={2.1} />
              <div>
                <strong>一个邮箱就够</strong>
                <p>收确认邮件、找回密码和接收提醒都用这个邮箱。</p>
              </div>
            </article>
            <article className="login-minimal-point">
              <Sparkles size={16} strokeWidth={2.1} />
              <div>
                <strong>AI 助手可用</strong>
                <p>登录后可以在问答、活动和搭子页继续提问。</p>
              </div>
            </article>
            <article className="login-minimal-point">
              <KeyRound size={16} strokeWidth={2.1} />
              <div>
                <strong>记录会保留</strong>
                <p>登录后可以接着看自己的通知、报名和申请。</p>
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
                <span>常用页面</span>
                <strong>5</strong>
              </div>
              <div>
                <span>登录方式</span>
                <strong>2</strong>
              </div>
              <div>
                <span>登录后</span>
                <strong>继续查看</strong>
              </div>
            </div>
          </div>
        </aside>

        <section className="login-minimal-panel">
          <header className="login-minimal-panel-head">
            <p className="auth-kicker">登录入口</p>
            <h2>登录 Campus Hub</h2>
            <p>用邮箱或 GitHub 登录，继续查看通知、记录和个人页面。</p>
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
                  <h3>开发入口</h3>
                  <p className="meta">只在显式开启时显示，不会默认出现在正式环境。</p>
                </div>
                <span className="viewer-role viewer-role-admin-lite">
                  <ShieldCheck size={14} strokeWidth={2.1} />
                  开发可见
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
