import { Container } from "@/design/layout/grid";
import { BookList } from "@/features/books/BookList";
import { CategoryDiscovery } from "../components/CategoryDiscovery";
import Header from "../Header";
import styles from "./discovery.module.css";

export default function Loading() {
  return (
    <>
      <Header />
      <main aria-busy="true" className={styles.catalog}>
        <h1 className="sr-only">Loading Bukie’s catalog</h1>
        <Container>
          <div className={styles.pending} aria-hidden />
        </Container>
        <CategoryDiscovery loading />
        <BookList loading spacing="dense" testId="new-arrivals-list" />
      </main>
    </>
  );
}
