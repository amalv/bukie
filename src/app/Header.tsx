"use client";

import LibraryBig from "lucide-react/dist/esm/icons/library-big.js";
import SlidersHorizontal from "lucide-react/dist/esm/icons/sliders-horizontal.js";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Container } from "@/design/layout/grid";
import { ThemeToggle } from "@/design/theme/ThemeToggle";
import styles from "./Header.module.css";

type Props = { search?: ReactNode; filters?: ReactNode; expanded?: boolean };

export default function Header({ search, filters, expanded = false }: Props) {
  const [open, setOpen] = useState(expanded);
  return (
    <header className={styles.masthead}>
      <Container>
        <div className={styles.bar}>
          <Link className={styles.brand} href="/" aria-label="Bukie home">
            <svg
              width="35"
              height="32"
              viewBox="0 0 36 32"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M1 7c6 0 11 2.4 15.7 7.5V30C11.3 25.6 6 24.9 1 24.9zM35 7c-6 0-11 2.4-15.7 7.5V30C24.7 25.6 30 24.9 35 24.9z" />
              <path d="M18 0c0 4 2.1 6 6 6-4 0-6 2-6 6 0-4-2-6-6-6 4 0 6-2 6-6Z" />
            </svg>
            Bukie
          </Link>
          {search && <div className={styles.search}>{search}</div>}
          {filters && (
            <button
              className={styles.filters}
              type="button"
              aria-expanded={open}
              aria-controls="catalog-filters"
              aria-label="Filters"
              onClick={() => setOpen(!open)}
            >
              <SlidersHorizontal width={17} height={17} aria-hidden />
              <span>Filters</span>
            </button>
          )}
          <Link href="/#all-books" className={styles.library}>
            <LibraryBig width={18} height={18} aria-hidden />
            All books
          </Link>
          <div className={styles.theme}>
            <ThemeToggle />
          </div>
        </div>
        {filters && (
          <div id="catalog-filters" hidden={!open} className={styles.panel}>
            {filters}
          </div>
        )}
      </Container>
    </header>
  );
}
