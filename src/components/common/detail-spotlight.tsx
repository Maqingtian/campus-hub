"use client";

import { motion } from "motion/react";
import Image from "next/image";

type DetailSpotlightProps = {
  eyebrow: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  chips?: string[];
  stats?: Array<{
    label: string;
    value: string | number;
  }>;
  actions?: React.ReactNode;
};

export function DetailSpotlight({
  eyebrow,
  title,
  description,
  imageSrc,
  imageAlt,
  chips = [],
  stats = [],
  actions,
}: DetailSpotlightProps) {
  return (
    <section className="detail-spotlight">
      <motion.div
        className="detail-spotlight-copy"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <span className="detail-spotlight-kicker">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>

        {chips.length > 0 ? (
          <div className="detail-spotlight-chip-row">
            {chips.map((chip) => (
              <span key={chip} className="detail-spotlight-chip">
                {chip}
              </span>
            ))}
          </div>
        ) : null}

        {stats.length > 0 ? (
          <div className="detail-spotlight-stat-grid">
            {stats.map((item) => (
              <article key={item.label} className="detail-spotlight-stat">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </div>
        ) : null}

        {actions ? <div className="detail-spotlight-actions">{actions}</div> : null}
      </motion.div>

      <motion.div
        className="detail-spotlight-visual"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: "easeOut", delay: 0.05 }}
      >
        <div className="detail-spotlight-frame">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            unoptimized
            sizes="(max-width: 1120px) 100vw, 42vw"
            className="detail-spotlight-image"
          />
        </div>
      </motion.div>
    </section>
  );
}
