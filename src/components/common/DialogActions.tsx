import type { ReactNode } from "react";

import styles from "./DialogActions.module.css";

/** The answer row at the end of a dialog, with the confirming answer last. Arc's Dialog has no footer slot. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
