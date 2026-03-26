"use client";

import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { campusMedia } from "@/constants/campus-media";

type CarouselSlide = (typeof campusMedia.carousel)[number];

const slides: CarouselSlide[] = [...campusMedia.carousel];

export function CampusShowcaseCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "start",
    duration: 30,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    onSelect();
    emblaApi.on("select", onSelect);

    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const timer = window.setInterval(() => {
      emblaApi.scrollNext();
    }, 4600);

    return () => {
      window.clearInterval(timer);
    };
  }, [emblaApi]);

  const currentSlide = useMemo(() => slides[selectedIndex] ?? slides[0], [selectedIndex]);

  return (
    <motion.section
      className="campus-carousel card"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div className="campus-carousel-top">
        <div className="campus-carousel-copy">
          <span className="campus-carousel-kicker">{currentSlide.eyebrow}</span>
          <h2>{currentSlide.title}</h2>
          <p>{currentSlide.description}</p>
        </div>
        <div className="campus-carousel-controls">
          <button type="button" className="carousel-nav" onClick={() => emblaApi?.scrollPrev()} aria-label="上一张">
            <ChevronLeft size={16} strokeWidth={2.1} />
          </button>
          <button type="button" className="carousel-nav" onClick={() => emblaApi?.scrollNext()} aria-label="下一张">
            <ChevronRight size={16} strokeWidth={2.1} />
          </button>
        </div>
      </div>

      <div className="campus-carousel-viewport" ref={emblaRef}>
        <div className="campus-carousel-track">
          {slides.map((slide) => (
            <div key={slide.id} className="campus-carousel-slide">
              <div className="campus-carousel-media">
                <Image
                  src={slide.imageSrc}
                  alt={slide.imageAlt}
                  fill
                  unoptimized
                  sizes="(max-width: 1120px) 100vw, 60vw"
                />
              </div>
              <div className="campus-carousel-overlay">
                <div className="campus-carousel-pill">
                  <Sparkles size={14} strokeWidth={2.1} />
                  校园场景
                </div>
                <div className="campus-carousel-stat-row">
                  {slide.stats.map((item) => (
                    <span key={item} className="campus-carousel-stat">
                      {item}
                    </span>
                  ))}
                </div>
                <Link href={slide.href} className="campus-carousel-link">
                  {slide.cta}
                  <ArrowRight size={16} strokeWidth={2.1} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="campus-carousel-dots" aria-label="轮播导航">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className={index === selectedIndex ? "campus-carousel-dot campus-carousel-dot-active" : "campus-carousel-dot"}
            onClick={() => emblaApi?.scrollTo(index)}
            aria-label={`切换到第 ${index + 1} 张`}
          />
        ))}
      </div>
    </motion.section>
  );
}
