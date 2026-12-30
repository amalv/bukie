import { Container, Grid } from "@/design/layout/grid";
import { BookCard } from "./BookCard";
import { BookCardSkeleton } from "./BookCard.skeleton";
import styles from "./BookList.module.css";
import type { WorkSummary } from "./types";

export type BookListProps = {
  works?: WorkSummary[];
  loading?: boolean;
  error?: string;
  /** Presentation selected by the containing surface. */
  presentation?: "grid" | "compact";
  /** Optional footer slot for pagination controls or extra actions */
  footer?: React.ReactNode;
  /** Optional current search string to improve empty-state copy */
  q?: string;
  /** Optional copy/action for recovering from an empty filtered result */
  emptyTitle?: string;
  emptyMessage?: string;
  emptyAction?: React.ReactNode;
  emptySuggestions?: string[];
  /** Limit a short preview to complete rows */
  preview?: boolean;
  /** Stable locator for the containing surface's list. */
  testId?: string;
};

export function BookList({
  works,
  loading,
  error,
  presentation = "grid",
  footer,
  q,
  emptyTitle = "No books found",
  emptyMessage,
  emptyAction,
  emptySuggestions = [
    "Try a different title or author",
    "Adjust or reset the active filters",
  ],
  preview = false,
  testId = "book-list",
}: BookListProps) {
  const isCompact = presentation === "compact";
  const listClassName = [
    "m-0 list-none p-0",
    isCompact ? styles.compactGrid : styles.catalogGrid,
    preview && !isCompact ? styles.preview : "",
  ].join(" ");

  if (loading) {
    const skeletonKeys = [
      "sk-1",
      "sk-2",
      "sk-3",
      "sk-4",
      "sk-5",
      "sk-6",
      "sk-7",
      "sk-8",
    ] as const;
    return (
      <Container>
        <p className="sr-only" role="status">
          Loading books
        </p>
        <Grid
          aria-hidden="true"
          as="ul"
          className={listClassName}
          data-presentation={presentation}
          data-testid={testId}
          gap="responsive"
        >
          {skeletonKeys.map((key) => (
            <li className="min-w-0 list-none" key={key}>
              <BookCardSkeleton presentation={presentation} />
            </li>
          ))}
        </Grid>
      </Container>
    );
  }
  if (error) {
    return (
      <Container>
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[color:var(--color-outline)] bg-[var(--color-surface)] p-[var(--spacing-3)] text-[var(--color-error)] shadow-[var(--elevation-0)]"
        >
          {error}
        </div>
      </Container>
    );
  }
  if (!loading && (!works || works.length === 0)) {
    return (
      <Container>
        <div
          className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-outline)] bg-[var(--color-surface)] p-[var(--spacing-3)] text-center text-[var(--color-on-surface)] shadow-[var(--elevation-0)]"
          aria-live="polite"
        >
          <p className="m-0 font-semibold">{emptyTitle}</p>
          <p className="m-0 opacity-80">
            {emptyMessage ? (
              emptyMessage
            ) : q ? (
              <>
                We couldn't find any results matching <em>"{q}"</em>.
              </>
            ) : (
              "Try searching by title or author."
            )}
          </p>
          {emptySuggestions.length > 0 ? (
            <ul className="mx-auto mt-3 max-w-[560px] list-disc px-4 text-left text-[0.95em] opacity-85">
              {emptySuggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          ) : null}
          {emptyAction ? (
            <div className="mt-[var(--spacing-2)]">{emptyAction}</div>
          ) : null}
        </div>
      </Container>
    );
  }
  return (
    <Container
      className={
        preview
          ? "book-list-grid-top-dense mt-[var(--spacing-2)] pt-[var(--spacing-1)] pb-[var(--spacing-2)]"
          : "book-list-grid-top mt-[var(--spacing-2)] pt-[var(--spacing-1)] pb-[var(--spacing-2)]"
      }
    >
      <Grid
        as="ul"
        className={listClassName}
        data-presentation={presentation}
        data-testid={testId}
        gap="responsive"
      >
        {works?.map((work) => (
          <li className="min-w-0 list-none" key={work.id}>
            <BookCard work={work} presentation={presentation} />
          </li>
        ))}
      </Grid>
      {footer ? (
        <div className="mt-[var(--spacing-3)] flex justify-center">
          {footer}
        </div>
      ) : null}
    </Container>
  );
}
