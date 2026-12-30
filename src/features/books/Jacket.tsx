"use client";

import Image from "next/image";
import {
  COVER_CACHE_ROUTE_PREFIX,
  PLACEHOLDER_COVER,
  resolveBookCoverSrc,
  shouldUnoptimizeImage,
} from "@/media/covers";
import styles from "./Jacket.module.css";

type Props = {
  title: string;
  author?: string;
  cover?: string;
  genre?: string;
  featured?: boolean;
  compact?: boolean;
};

// The design underneath is decorative type, independent of edition artwork.
export function Jacket({
  title,
  author,
  cover,
  genre,
  featured,
  compact,
}: Props) {
  const src = resolveBookCoverSrc(cover);
  const color = Array.from(title).reduce(
    (sum, c) => (4 * sum + c.charCodeAt(0)) % 7,
    0,
  );
  return (
    <div
      className={styles.jacket}
      data-tone={color}
      data-genre={genre}
      data-long={title.length > 35 || undefined}
      data-featured={featured || undefined}
      aria-hidden
    >
      <div className={styles.lettering}>
        <span data-type={author} />
        <strong data-type={title} />
        <div className={styles.emblem} />
      </div>
      {src !== PLACEHOLDER_COVER && (
        <Image
          key={src}
          src={
            src.startsWith(COVER_CACHE_ROUTE_PREFIX)
              ? `${src}?fallback=typeset`
              : src
          }
          alt=""
          fill
          sizes={
            featured
              ? "196px"
              : compact
                ? "66px"
                : "(min-width: 768px) 165px, (min-width: 510px) 23vw, (min-width: 360px) 30vw, 44vw"
          }
          loading={featured ? "eager" : "lazy"}
          unoptimized={shouldUnoptimizeImage(src)}
          className="object-contain object-center"
          onLoad={({ currentTarget }) => {
            // The media route returns a transparent 1px image for missing artwork.
            if (currentTarget.naturalWidth > 1) {
              currentTarget.style.backgroundColor = "#141414";
            }
          }}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
    </div>
  );
}
