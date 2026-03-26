"use client";

import { motion } from "motion/react";
import Image from "next/image";

type StudioCue = {
  icon: React.ReactNode;
  title: string;
  description: string;
};

type CreationStudioProps = {
  eyebrow: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  pills?: string[];
  cues: StudioCue[];
};

export function CreationStudio({
  eyebrow,
  title,
  description,
  imageSrc,
  imageAlt,
  pills = [],
  cues,
}: CreationStudioProps) {
  return (
    <section className="creation-studio">
      <motion.div
        className="creation-studio-copy"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <span className="creation-studio-kicker">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>

        {pills.length > 0 ? (
          <div className="creation-studio-pill-row">
            {pills.map((pill) => (
              <span key={pill} className="creation-studio-pill">
                {pill}
              </span>
            ))}
          </div>
        ) : null}

        <div className="creation-studio-cue-grid">
          {cues.map((cue) => (
            <article key={cue.title} className="creation-studio-cue">
              <span className="creation-studio-cue-icon">{cue.icon}</span>
              <div>
                <strong>{cue.title}</strong>
                <p>{cue.description}</p>
              </div>
            </article>
          ))}
        </div>
      </motion.div>

      <motion.div
        className="creation-studio-visual"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: "easeOut", delay: 0.05 }}
      >
        <div className="creation-studio-frame">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            unoptimized
            sizes="(max-width: 1120px) 100vw, 42vw"
            className="creation-studio-image"
          />
        </div>
      </motion.div>
    </section>
  );
}
