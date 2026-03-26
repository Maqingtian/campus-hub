"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BellRing, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { signIn } from "next-auth/react";
import { requestApi } from "@/components/common/api";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { useFeedback } from "@/components/common/use-feedback";

type RegisterResponse = {
  id: string;
  name: string | null;
  email: string | null;
  emailVerifiedAt: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
};

const registerHighlights = [
  {
    title: "邮箱确认",
    description: "注册后可以用同一个邮箱接收提醒、找回密码和完成账号确认。",
    icon: Mail,
  },
  {
    title: "消息同步",
    description: "问答、活动、搭子和地图里的提醒，都可以按你的偏好同步到邮箱。",
    icon: BellRing,
  },
  {
    title: "账号更稳妥",
    description: "设置邮箱密码后，常用登录和账号找回都会更方便。",
    icon: LockKeyhole,
  },
];

function formatDeliveryMessage(result: { deliveryMode?: string | null; logPath?: string | null }) {
  if (result.deliveryMode === "smtp") {
    return "验证码已发送，请留意邮箱。";
  }

  if (result.deliveryMode === "log") {
    return "验证码请求已提交，请稍后再试。";
  }

  return "验证码请求已提交，请留意邮箱。";
}

export function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const loginHref = useMemo(
    () => `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`,
    [callbackUrl],
  );

  const onSendCode = async () => {
    clearFeedback();

    if (!email.trim()) {
      showError("先填写邮箱，再发送验证码。");
      return;
    }

    setSendingCode(true);

    try {
      const result = await requestApi<{
        accepted: boolean;
        expiresInMinutes: number;
        deliveryMode: string | null;
        logPath: string | null;
      }>("/api/auth/register/code", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      showSuccess(`验证码 ${result.expiresInMinutes} 分钟内有效。${formatDeliveryMessage(result)}`);
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSendingCode(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    if (!name.trim() || !email.trim() || !code.trim() || !password) {
      showError("请填写昵称、邮箱、验证码和密码。");
      return;
    }

    if (password !== confirmPassword) {
      showError("两次输入的密码不一致。");
      return;
    }

    setSubmitting(true);

    try {
      await requestApi<RegisterResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          code: code.trim(),
          password,
        }),
      });

      const signInResult = await signIn("credentials", {
        email: email.trim(),
        password,
        callbackUrl,
        redirect: false,
      });

      if (!signInResult || signInResult.error) {
        showError("注册成功，但自动登录失败了，请返回登录页继续。");
        return;
      }

      showSuccess("注册成功，正在进入社区。");
      router.push(signInResult.url ?? callbackUrl);
      router.refresh();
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
          <span className="hero-kicker">邮箱注册</span>
          <h1>创建你的 Campus Hub 账号</h1>
          <p>用常用邮箱注册后，提醒、账号确认和密码找回都会跟着接起来。</p>
        </div>

        <div className="login-module-grid">
          {registerHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="login-module-card">
                <span className="feature-icon">
                  <Icon size={18} strokeWidth={2.1} />
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="auth-panel auth-panel-modern">
        <header className="auth-brand">
          <p className="auth-kicker">邮箱注册</p>
          <h2>注册新账号</h2>
          <p>建议填写你会长期使用的邮箱，后续提醒都会同步到这里。</p>
        </header>

        <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

        <form className="list" onSubmit={onSubmit}>
          <label htmlFor="register-name">昵称</label>
          <input
            id="register-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="例如：张三 / 22级软件工程"
            autoComplete="nickname"
          />

          <label htmlFor="register-email">邮箱</label>
          <div className="row">
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="student@example.com"
              autoComplete="email"
            />
            <button type="button" className="secondary" onClick={onSendCode} disabled={sendingCode}>
              {sendingCode ? "发送中..." : "发送验证码"}
            </button>
          </div>

          <label htmlFor="register-code">邮箱验证码</label>
          <input
            id="register-code"
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="请输入 6 位数字验证码"
            inputMode="numeric"
          />

          <label htmlFor="register-password">密码</label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="至少 8 位，建议包含字母和数字"
            autoComplete="new-password"
          />

          <label htmlFor="register-confirm-password">确认密码</label>
          <input
            id="register-confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="请再输入一次密码"
            autoComplete="new-password"
          />

          <div className="row">
            <button type="submit" disabled={submitting}>
              {submitting ? "注册中..." : "完成注册"}
            </button>
          </div>
        </form>

        <section className="auth-note auth-note-modern">
          <div className="section-head section-head-compact">
            <div>
              <h3>注册后就能开始</h3>
              <p className="meta">你可以继续提问、报名活动、申请搭子，也能在通知页里慢慢把提醒调舒服。</p>
            </div>
            <span className="viewer-role viewer-role-admin-lite">
              <ShieldCheck size={14} strokeWidth={2.1} />
              统一账号
            </span>
          </div>

          <div className="list">
            <p className="meta">1. 用邮箱密码直接登录</p>
            <p className="meta">2. 接收重要提醒和找回密码邮件</p>
            <p className="meta">3. 自动接入工作台、通知和 AI 助手</p>
          </div>

          <div className="row">
            <span className="meta">已经有账号？</span>
            <Link className="inline-link" href={loginHref}>
              返回登录
            </Link>
          </div>
        </section>
      </section>
    </main>
  );
}
