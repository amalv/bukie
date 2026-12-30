import Link from "next/link";
import { Jacket } from "./Jacket";

import { presentAuthors, presentBibliographicMeta } from "./presentation";
import type { WorkSummary } from "./types";

export type BookCardProps = {
  work: WorkSummary;
  presentation?: "grid" | "compact";
};

export function BookCard({ work, presentation = "grid" }: BookCardProps) {
  const isCompact = presentation === "compact";
  const authors = presentAuthors(work);
  const bibliographicMeta = presentBibliographicMeta(work);
  return (
    <article
      className={[
        "group book-card relative flex h-full min-w-0 rounded-[var(--radius-md)] border border-[color:var(--color-outline)] bg-[var(--color-surface)] shadow-[var(--elevation-1)] motion-safe:transition-[box-shadow,transform,border-color] motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:-translate-y-[2px] motion-safe:hover:border-[color:var(--color-primary)] motion-safe:hover:shadow-[var(--elevation-3)]",
        isCompact ? "min-h-[99px] flex-row items-center" : "flex-col",
      ].join(" ")}
      data-presentation={presentation}
    >
      <div
        className={[
          "relative shrink-0 overflow-hidden bg-[var(--color-overlay)]",
          isCompact
            ? "h-[99px] w-[66px] rounded-l-[var(--radius-md)]"
            : "w-full rounded-t-[var(--radius-md)] aspect-[2/3]",
        ].join(" ")}
      >
        <Jacket
          title={work.title}
          author={authors?.full}
          compact={isCompact}
          genre={work.primaryCategory?.slug}
          cover={
            work.cover?.objectKey ?? work.preferredEdition?.cover?.objectKey
          }
        />
      </div>
      <div
        className={[
          "flex min-w-0 flex-1 flex-col gap-[var(--spacing-0-5)] p-[var(--spacing-1-5)]",
          isCompact ? "justify-center" : "",
        ].join(" ")}
      >
        <h3
          className={`m-0 text-left text-[var(--type-md)] leading-[var(--line-tight)] font-bold text-[var(--color-on-surface)] [overflow-wrap:anywhere] ${isCompact ? "" : "line-clamp-2"}`}
        >
          <Link
            href={`/books/${work.id}`}
            aria-label={`View details for ${work.title}`}
            className="text-inherit no-underline outline-none after:absolute after:inset-0 after:rounded-[var(--radius-md)] focus-visible:text-[var(--color-primary)] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--color-primary)]"
          >
            {work.title}
          </Link>
        </h3>
        {authors ? (
          <p
            className={`m-0 text-left text-[var(--type-sm)] leading-[var(--line-normal)] text-[var(--color-on-surface)] [overflow-wrap:anywhere] ${isCompact ? "" : "line-clamp-2"}`}
          >
            {authors.truncated ? (
              <>
                <span aria-hidden="true">{authors.visible}</span>
                <span className="sr-only">{authors.full}</span>
              </>
            ) : (
              authors.visible
            )}
          </p>
        ) : null}
        {bibliographicMeta ? (
          <p className="m-0 [overflow-wrap:anywhere] text-left text-[var(--type-xs)] leading-[var(--line-normal)] text-[color:var(--color-on-surface)]">
            {bibliographicMeta}
          </p>
        ) : null}
      </div>
    </article>
  );
}
