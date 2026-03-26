"use client";

import Link from "next/link";
import { BellRing, MailCheck, SlidersHorizontal } from "lucide-react";
import { NotificationSettingsPanel } from "@/components/settings/notification-settings-panel";

export function NotificationSettingsPage() {
  return (
    <main className="page-panel workspace-page">
      <section className="hero-banner hero-banner-compact">
        <div className="hero-copy">
          <span className="hero-kicker">账号设置</span>
          <h1 className="page-title">通知设置</h1>
          <p className="page-subtitle">
            管理收信邮箱和提醒偏好，让消息更清楚，也更克制。
          </p>
        </div>
        <div className="hero-side-card">
          <div className="hero-side-head">
            <BellRing size={18} strokeWidth={2.1} />
            <span>设置说明</span>
          </div>
          <div className="hero-action-grid">
            <Link href="/notifications" className="hero-action-card">
              <BellRing size={18} strokeWidth={2.1} />
              <div>
                <strong>返回通知中心</strong>
                <p>查看全部站内消息并处理已读</p>
              </div>
            </Link>
            <Link href="/me#account-settings" className="hero-action-card">
              <MailCheck size={18} strokeWidth={2.1} />
              <div>
                <strong>账号安全</strong>
                <p>继续管理邮箱密码与登录方式</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <NotificationSettingsPanel
        title="邮箱同步与提醒偏好"
        description="在这里确认邮箱、试发邮件，并分别控制各类通知。"
        action={
          <Link href="/notifications" className="inline-link">
            返回通知中心
          </Link>
        }
      />

      <section className="list page-section">
        <div className="section-head">
          <div>
            <h2>使用建议</h2>
            <p className="meta">建议先确认邮箱，再调整提醒。</p>
          </div>
        </div>
        <div className="feature-grid">
          <article className="feature-card feature-card-static">
            <span className="feature-icon">
              <MailCheck size={18} strokeWidth={2.1} />
            </span>
            <div className="feature-copy">
              <p className="meta">收信邮箱</p>
              <strong>先完成确认</strong>
              <p>确认后，提醒和安全邮件都会发到这里。</p>
            </div>
          </article>
          <article className="feature-card feature-card-static">
            <span className="feature-icon">
              <SlidersHorizontal size={18} strokeWidth={2.1} />
            </span>
            <div className="feature-copy">
              <p className="meta">分类订阅</p>
              <strong>再调开关</strong>
              <p>分别控制各类通知是否发邮件。</p>
            </div>
          </article>
          <article className="feature-card feature-card-static">
            <span className="feature-icon">
              <BellRing size={18} strokeWidth={2.1} />
            </span>
            <div className="feature-copy">
              <p className="meta">提醒联动</p>
              <strong>最后试发一次</strong>
              <p>发一封确认邮件，看看收件是否正常。</p>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
