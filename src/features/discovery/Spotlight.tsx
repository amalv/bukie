"use client";

import ArrowRight from "lucide-react/dist/esm/icons/arrow-right.js";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left.js";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.js";
import Sparkles from "lucide-react/dist/esm/icons/sparkles.js";
import Link from "next/link";
import { useState } from "react";
import { Jacket } from "../books/Jacket";
import styles from "./Spotlight.module.css";
import type { SpotlightPick } from "./spotlightPicks";

export function Spotlight({ picks }: { picks: SpotlightPick[] }) {
  const [index, setIndex] = useState(0);
  const position = picks.length ? index % picks.length : 0;
  const pick = picks[position];
  if (!pick) return null;
  const step = (direction: number) =>
    setIndex((current) => (current + direction + picks.length) % picks.length);
  return (
    <section
      aria-label="Book spotlight"
      className={styles.spotlight}
      data-scene={pick.slug}
    >
      <div className={styles.landscape} aria-hidden />
      <div className={styles.copy} aria-live="polite" aria-atomic="true">
        <div className={styles.heading}>
          <p className={styles.eyebrow}>
            <Sparkles width={17} height={17} aria-hidden />
            Book spotlight
          </p>
          <p className={styles.title}>{pick.title}</p>
          <p className={styles.byline}>
            <span>{pick.author}</span>
            {pick.category && <span>{pick.category}</span>}
          </p>
        </div>
        <p className={styles.intro}>{pick.intro}</p>
        <Link
          className={styles.action}
          href={`/books/${pick.id}`}
          aria-label={`Open ${pick.title}`}
        >
          View book <ArrowRight width={17} height={17} aria-hidden />
        </Link>
      </div>
      <div className={styles.book} data-testid="featured-cover" aria-hidden>
        <Jacket
          key={pick.id}
          title={pick.title}
          author={pick.author}
          cover={pick.cover}
          genre={pick.slug}
          featured
        />
      </div>
      {picks.length > 1 && (
        <div className={styles.controls}>
          <button
            type="button"
            aria-label="Previous book"
            onClick={() => step(-1)}
          >
            <ChevronLeft width={20} height={20} aria-hidden />
          </button>
          <span aria-hidden>
            {position + 1} / {picks.length}
          </span>
          <button type="button" aria-label="Next book" onClick={() => step(1)}>
            <ChevronRight width={20} height={20} aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}
