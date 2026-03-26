"use client";

import Image from "next/image";

type ModuleHeroStat = {
  label: string;
  value: string | number;
  note: string;
};

type ModuleHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  artSrc: string;
  artAlt: string;
  chips?: string[];
  stats?: ModuleHeroStat[];
  actions?: React.ReactNode;
  highlights?: Array<{
    label: string;
    value: string;
  }>;
};

export function ModuleHero({
  eyebrow,
  title,
  description,
  artSrc,
  artAlt,
  chips = [],
  stats = [],
  actions,
  highlights = [],
}: ModuleHeroProps) {
  return (
    <section className="module-hero">
      <div className="module-hero-copy">
        <span className="module-hero-kicker">{eyebrow}</span>
        <div className="module-hero-head">
          <h1 className="module-hero-title">{title}</h1>
          <p className="module-hero-description">{description}</p>
        </div>

        {chips.length > 0 ? (
          <div className="module-hero-chip-row">
            {chips.map((chip) => (
              <span key={chip} className="module-hero-chip">
                {chip}
              </span>
            ))}
          </div>
        ) : null}

        {actions ? <div className="module-hero-actions">{actions}</div> : null}

        {stats.length > 0 ? (
          <div className="module-hero-stat-grid">
            {stats.map((item) => (
              <article key={item.label} className="module-hero-stat">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <p>{item.note}</p>
              </article>
            ))}
          </div>
        ) : null}
      </div>

      <div className="module-hero-visual">
        <div className="module-hero-visual-frame">
          <Image
            src={artSrc}
            alt={artAlt}
            fill
            unoptimized
            sizes="(max-width: 1120px) 100vw, 36vw"
            className="module-hero-image"
          />
          <div className="module-hero-visual-glow module-hero-visual-glow-a" />
          <div className="module-hero-visual-glow module-hero-visual-glow-b" />
        </div>

        {highlights.length > 0 ? (
          <div className="module-hero-highlight-grid">
            {highlights.map((item) => (
              <article key={item.label} className="module-hero-highlight">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
