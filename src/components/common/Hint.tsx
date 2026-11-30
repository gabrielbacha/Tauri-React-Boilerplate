import type { ReactElement } from "react";

import { Tooltip } from "@/components/arc/tooltip/tooltip";

import styles from "./Hint.module.css";

/** A tooltip that names a control and shows its keyboard shortcut from the command registry. */
export function Hint({
  label,
  children,
  shortcut,
  side = "right",
}: {
  label: string;
  shortcut?: string;
  children: ReactElement;
  side?: "top" | "right" | "bottom" | "left";
}): ReactElement {
  return (
    <Tooltip
      side={side}
      content={
        shortcut ? (
          <span className={styles.hint}>
            <span>{label}</span>
            <kbd className={styles.shortcut}>{shortcut}</kbd>
          </span>
        ) : (
          label
        )
      }
    >
      {children}
    </Tooltip>
  );
}
