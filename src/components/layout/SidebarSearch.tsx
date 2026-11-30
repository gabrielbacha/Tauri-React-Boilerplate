import Search from "lucide-react/dist/esm/icons/search.mjs";
import type { ReactElement } from "react";

import styles from "./SidebarSearch.module.css";

/** The sidebar's search field. It looks like a field and opens the command palette, which does the searching. */
export default function SidebarSearch({ shortcut, onOpen }: { shortcut?: string; onOpen: () => void }): ReactElement {
  return (
    <div className={styles.row}>
      <button
        type="button"
        className={styles.search}
        aria-haspopup="dialog"
        aria-label="Search commands"
        onClick={onOpen}
      >
        <Search aria-hidden="true" className={styles.icon} />
        <span className={styles.placeholder}>Search</span>
        {shortcut ? (
          <kbd className={styles.key} aria-hidden="true">
            {shortcut}
          </kbd>
        ) : null}
      </button>
    </div>
  );
}
