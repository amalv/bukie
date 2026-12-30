import Grid from "lucide-react/dist/esm/icons/layout-grid.js";
import List from "lucide-react/dist/esm/icons/list.js";
import type { BookListProps } from "./BookList";
import styles from "./CatalogView.module.css";

type View = NonNullable<BookListProps["presentation"]>;

const choices = [
  { value: "grid", label: "Grid", icon: Grid },
  { value: "compact", label: "List", icon: List },
] as const;

export function CatalogView({
  value,
  onChange,
}: {
  value: View;
  onChange: (value: View) => void;
}) {
  return (
    <fieldset className={styles.switcher} aria-label="Catalog view">
      {choices.map(({ value: view, label, icon: Icon }) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          onClick={() => onChange(view)}
        >
          <Icon width={17} height={17} aria-hidden />
          <span className="sr-only sm:not-sr-only">{label}</span>
        </button>
      ))}
    </fieldset>
  );
}
