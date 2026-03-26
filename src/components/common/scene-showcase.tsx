"use client";

import Image from "next/image";
import { motion } from "motion/react";

type SceneShowcaseProps = {
  eyebrow: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  chips?: string[];
  stats?: Array<{
    label: string;
    value: string | number;
    note: string;
  }>;
};

export function SceneShowcase({
  eyebrow,
  title,
  description,
  imageSrc,
  imageAlt,
  chips = [],
  stats = [],
}: SceneShowcaseProps) {
  return (
    <section className="scene-showcase">
      <motion.div
        className="scene-showcase-visual"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <div className="scene-showcase-frame">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            unoptimized
            sizes="(max-width: 1120px) 100vw, 42vw"
            className="scene-showcase-image"
          />
        </div>
      </motion.div>

      <motion.div
        className="scene-showcase-copy"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: "easeOut", delay: 0.06 }}
      >
        <span className="scene-showcase-kicker">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>

        {chips.length > 0 ? (
          <div className="scene-showcase-chip-row">
            {chips.map((chip) => (
              <span key={chip} className="scene-showcase-chip">
                {chip}
              </span>
            ))}
          </div>
        ) : null}

        {stats.length > 0 ? (
          <div className="scene-showcase-stat-grid">
            {stats.map((item) => (
              <article key={item.label} className="scene-showcase-stat">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <p>{item.note}</p>
              </article>
            ))}
          </div>
        ) : null}
      </motion.div>
    </section>
  );
}
