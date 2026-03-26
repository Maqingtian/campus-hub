"use client";

import Link from "next/link";
import { Bot, Sparkles } from "lucide-react";

type AiPresenceBannerProps = {
  title: string;
  description: string;
  bullets: string[];
  actionHref: string;
  actionLabel: string;
};

export function AiPresenceBanner({
  title,
  description,
  bullets,
  actionHref,
  actionLabel,
}: AiPresenceBannerProps) {
  return (
    <section className="ai-presence-banner">
      <div className="ai-presence-copy">
        <span className="hero-kicker">
          <Bot size={14} strokeWidth={2.1} />
          本页可直接调用 AI
        </span>
        <h2>{title}</h2>
        <p className="meta">{description}</p>
      </div>

      <div className="ai-presence-meta">
        <div className="ai-presence-list">
          {bullets.map((item) => (
            <div key={item} className="ai-presence-item">
              <Sparkles size={14} strokeWidth={2.1} />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <Link href={actionHref} className="inline-link">
          {actionLabel}
        </Link>
      </div>
    </section>
  );
}
