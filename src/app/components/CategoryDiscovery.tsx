import Castle from "lucide-react/dist/esm/icons/castle.js";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.js";
import Fingerprint from "lucide-react/dist/esm/icons/fingerprint-pattern.js";
import Globe from "lucide-react/dist/esm/icons/globe.js";
import Landmark from "lucide-react/dist/esm/icons/landmark.js";
import Orbit from "lucide-react/dist/esm/icons/orbit.js";
import Link from "next/link";
import { Container } from "@/design/layout/grid";
import type { CatalogCategory } from "@/features/books/catalogQuery";
import {
  categoryCatalogHref,
  HOME_SECTIONS,
  sectionContext,
} from "@/features/discovery/homeSections";
import styles from "./CategoryDiscovery.module.css";
import { SectionHeader } from "./SectionHeader";

type Props = {
  categories?: CatalogCategory[];
  error?: boolean;
  loading?: boolean;
};

const icons: Record<string, typeof Castle> = {
  classics: Landmark,
  fantasy: Castle,
  "mystery-thriller": Fingerprint,
  "non-fiction": Globe,
  "science-fiction": Orbit,
};

const definition = HOME_SECTIONS.categories;

export function CategoryDiscovery({
  categories,
  error = false,
  loading = false,
}: Props) {
  return (
    <section aria-labelledby="browse-by-category">
      <Container>
        <SectionHeader
          id="browse-by-category"
          title={definition.label}
          description={definition.userNeed}
          context={sectionContext(definition)}
        />
        {loading ? (
          <>
            <p className="sr-only" role="status">
              Loading catalog categories
            </p>
            <ul
              aria-hidden="true"
              className={styles.categories}
              data-testid="category-list"
            >
              {["one", "two", "three", "four", "five"].map((key) => (
                <li
                  className="h-14 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-overlay)] motion-reduce:animate-none"
                  key={key}
                />
              ))}
            </ul>
          </>
        ) : error ? (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-[color:var(--color-outline)] bg-[var(--color-background)] p-[var(--spacing-2)] text-[var(--color-error)]"
          >
            <p className="m-0">{definition.errorMessage}</p>
            <a
              className="mt-[var(--spacing-1)] inline-flex min-h-11 items-center text-[var(--color-primary)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              href={definition.continuation.href}
            >
              {definition.continuation.label}
            </a>
          </div>
        ) : categories && categories.length > 0 ? (
          <ul className={styles.categories} data-testid="category-list">
            {categories.map((category) => {
              const Icon = icons[category.slug] ?? Globe;
              return (
                <li className="min-w-0" key={category.slug}>
                  <Link
                    href={categoryCatalogHref(category.slug)}
                    prefetch={false}
                    aria-label={`${category.label} books`}
                    data-discovery-link={category.slug}
                    className={styles.tile}
                  >
                    <Icon
                      aria-hidden
                      width={27}
                      height={27}
                      strokeWidth={1.6}
                    />
                    <span>{category.label}</span>
                    <ChevronRight aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div
            className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-outline)] bg-[var(--color-background)] p-[var(--spacing-2)]"
            aria-live="polite"
          >
            <p className="m-0">{definition.emptyMessage}</p>
            <a
              className="mt-[var(--spacing-1)] inline-flex min-h-11 items-center text-[var(--color-primary)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              href={definition.continuation.href}
            >
              {definition.continuation.label}
            </a>
          </div>
        )}
      </Container>
    </section>
  );
}
