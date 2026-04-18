"use client";

import Link from "next/link";
import {
  BellRing,
  Bot,
  Compass,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UsersRound,
  WandSparkles,
} from "lucide-react";

type AiCapabilityShowcaseProps = {
  showAdminCapability: boolean;
};

const baseCapabilities = [
  {
    title: "AI 社区助手",
    description: "在 /ai 里可直接问最近的问题、活动和通知。",
    href: "/ai",
    actionLabel: "打开 AI 助手",
    icon: Bot,
  },
  {
    title: "回答草稿",
    description: "问题详情页可整理讨论内容，并生成回答草稿。",
    href: "/questions",
    actionLabel: "去看问答",
    icon: MessageSquareText,
  },
  {
    title: "申请备注",
    description: "搭子详情页可生成申请备注。",
    href: "/partners",
    actionLabel: "去看搭子",
    icon: UsersRound,
  },
  {
    title: "地图摘要",
    description: "地图页会把多条评价整理成一段摘要。",
    href: "/map",
    actionLabel: "去看地图",
    icon: Compass,
  },
  {
    title: "通知摘要",
    description: "通知页可把多条消息整理成一段摘要。",
    href: "/notifications",
    actionLabel: "去看通知",
    icon: BellRing,
  },
  {
    title: "发布页草稿",
    description: "提问、活动和搭子发布页都能先生成一版草稿。",
    href: "/questions/new",
    actionLabel: "开始写内容",
    icon: WandSparkles,
  },
];

export function AiCapabilityShowcase({ showAdminCapability }: AiCapabilityShowcaseProps) {
  const capabilities = showAdminCapability
    ? [
        ...baseCapabilities,
        {
          title: "管理摘要",
          description: "管理台可生成最近内容摘要。",
          href: "/admin",
          actionLabel: "去看管理台",
          icon: ShieldCheck,
        },
      ]
    : baseCapabilities;

  return (
    <section className="list page-section">
      <div className="section-head">
        <div>
          <h2>AI 能做什么</h2>
          <p className="meta">问答、活动、搭子、地图和通知页都能直接用。</p>
        </div>
      </div>

      <div className="ai-capability-grid">
        {capabilities.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.title} href={item.href} className="ai-capability-card">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="type-badge type-badge-system">
                  <Sparkles size={14} strokeWidth={2.1} />
                  AI 可用
                </span>
                <span className="feature-icon">
                  <Icon size={18} strokeWidth={2.1} />
                </span>
              </div>
              <div className="list">
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
              <span className="inline-link ai-capability-link">{item.actionLabel}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
