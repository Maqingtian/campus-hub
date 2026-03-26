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
    description: "在 /ai 里直接问站内热点、内容方向和接下来适合先做什么。",
    href: "/ai",
    actionLabel: "打开 AI 助手",
    icon: Bot,
  },
  {
    title: "问题分析与回答帮写",
    description: "问题详情页会先整理讨论重点，再给你一版回答草稿。",
    href: "/questions",
    actionLabel: "去看问答",
    icon: MessageSquareText,
  },
  {
    title: "搭子申请帮写",
    description: "搭子详情页可以自动生成更自然的申请备注。",
    href: "/partners",
    actionLabel: "去看搭子",
    icon: UsersRound,
  },
  {
    title: "地图评价摘要",
    description: "地图页会把多条评价收成更好读的推荐点和注意事项。",
    href: "/map",
    actionLabel: "去看地图",
    icon: Compass,
  },
  {
    title: "通知速览",
    description: "通知中心可以先帮你把消息拎成重点，再决定先看哪条。",
    href: "/notifications",
    actionLabel: "去看通知",
    icon: BellRing,
  },
  {
    title: "发布页帮写",
    description: "提问、活动和搭子发布页都能先给你一版更完整的草稿。",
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
          description: "管理台也能先生成一版概览，方便快速过一遍最近内容。",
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
          <p className="meta">它不只在单独页面里，也会跟着问答、活动、搭子、地图和通知一起出现。</p>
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
