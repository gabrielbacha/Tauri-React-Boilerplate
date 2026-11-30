import type { ReactNode } from "react";

import { Hint } from "@/components/common/Hint";

import styles from "./DragWindowRegion.module.css";

/** The title-bar corner that moves the window, and the caption buttons on Windows and Linux. */
export default function DragWindowRegion() {
  const isMac = window.desktop.window.platform === "macos";

  return (
    <div className={styles.region} data-drag-region>
      {!isMac ? (
        <div className={styles.controls} data-no-drag>
          <WindowButton label="Minimize" onClick={() => void window.desktop.window.minimize()}>
            <path d="M3 8h10" />
          </WindowButton>
          <WindowButton label="Maximize" onClick={() => void window.desktop.window.toggleMaximize()}>
            <rect x="3.5" y="3.5" width="9" height="9" rx=".5" />
          </WindowButton>
          <WindowButton label="Close" danger onClick={() => void window.desktop.window.close()}>
            <path d="m4 4 8 8m0-8-8 8" />
          </WindowButton>
        </div>
      ) : null}
    </div>
  );
}

function WindowButton({
  label,
  danger = false,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Hint label={label} side="bottom">
      <button type="button" aria-label={label} onClick={onClick} className={styles.button} data-danger={danger}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
          {children}
        </svg>
      </button>
    </Hint>
  );
}
