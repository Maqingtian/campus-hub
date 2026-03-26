import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";

type InsightTone = "primary" | "accent" | "sky" | "neutral";

type BusinessMetric = {
  label: string;
  value: string | number;
  note: string;
  tone?: InsightTone;
};

type BusinessBreakdown = {
  label: string;
  value: number;
  note: string;
  tone?: InsightTone;
};

type BusinessHighlight = {
  label: string;
  value: string;
  note: string;
  href?: string;
};

type BusinessInsightBoardProps = {
  eyebrow: string;
  title: string;
  description: string;
  metrics: BusinessMetric[];
  breakdown: BusinessBreakdown[];
  highlights: BusinessHighlight[];
  breakdownTitle?: string;
  highlightsTitle?: string;
};

function getToneClass(tone?: InsightTone) {
  if (tone === "accent") {
    return "business-metric-accent";
  }
  if (tone === "sky") {
    return "business-metric-sky";
  }
  if (tone === "neutral") {
    return "business-metric-neutral";
  }
  return "business-metric-primary";
}

export function BusinessInsightBoard({
  eyebrow,
  title,
  description,
  metrics,
  breakdown,
  highlights,
  breakdownTitle = "内容分布",
  highlightsTitle = "值得先看",
}: BusinessInsightBoardProps) {
  const maxBreakdown = Math.max(...breakdown.map((item) => item.value), 1);

  return (
    <section className="business-insight-board">
      <div className="business-insight-head">
        <div className="business-insight-copy">
          <span className="business-insight-kicker">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="business-insight-mark">
          <BarChart3 size={18} strokeWidth={2.1} />
          <span>Overview</span>
        </div>
      </div>

      <div className="business-insight-metrics">
        {metrics.map((item) => (
          <article key={item.label} className={`business-metric-card ${getToneClass(item.tone)}`}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <p>{item.note}</p>
          </article>
        ))}
      </div>

      <div className="business-insight-grid">
        <article className="business-panel-card">
          <div className="business-panel-head">
            <strong>{breakdownTitle}</strong>
          </div>
          <div className="business-breakdown-list">
            {breakdown.map((item) => {
              const width = `${Math.max((item.value / maxBreakdown) * 100, item.value > 0 ? 18 : 8)}%`;
              return (
                <div key={item.label} className="business-breakdown-item">
                  <div className="business-breakdown-top">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                  <div className="business-breakdown-track">
                    <span className={`business-breakdown-fill ${getToneClass(item.tone)}`} style={{ width }} />
                  </div>
                  <p>{item.note}</p>
                </div>
              );
            })}
          </div>
        </article>

        <article className="business-panel-card">
          <div className="business-panel-head">
            <strong>{highlightsTitle}</strong>
          </div>
          <div className="business-highlight-list">
            {highlights.map((item) =>
              item.href ? (
                <Link key={`${item.label}-${item.value}`} href={item.href} className="business-highlight-item">
                  <div className="business-highlight-copy">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <p>{item.note}</p>
                  </div>
                  <ArrowRight size={16} strokeWidth={2.1} />
                </Link>
              ) : (
                <article key={`${item.label}-${item.value}`} className="business-highlight-item">
                  <div className="business-highlight-copy">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <p>{item.note}</p>
                  </div>
                </article>
              ),
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
