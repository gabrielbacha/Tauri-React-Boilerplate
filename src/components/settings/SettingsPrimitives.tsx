import { useId, type ReactElement, type ReactNode } from "react";

import type { SettingId } from "@/settings/settings-navigation";

import styles from "./Settings.module.css";

/** A titled group of setting rows. Embedded in an Overview panel, the panel's own heading replaces the title. */
export function SettingsSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}): ReactElement {
  const id = useId();
  return (
    <section className={styles.section} aria-labelledby={id}>
      <header className={styles.sectionHeader}>
        <div className={styles.sectionText}>
          <h2 id={id}>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {action ? <div className={styles.sectionAction}>{action}</div> : null}
      </header>
      <div className={styles.rows}>{children}</div>
    </section>
  );
}

/** One setting: its name and what it does on the left, its control on the right, and an optional line below both. */
export function SettingRow({
  settingId,
  title,
  description,
  children,
  footer,
}: {
  settingId: SettingId;
  title: ReactNode;
  description: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}): ReactElement {
  const id = useId();
  return (
    <div id={`setting-${settingId}`} className={styles.row} role="group" aria-labelledby={id}>
      <div className={styles.rowText}>
        <h3 id={id}>{title}</h3>
        <div className={styles.description}>{description}</div>
      </div>
      {children ? <div className={styles.control}>{children}</div> : null}
      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </div>
  );
}

/** The wording the operating system uses for its own places and actions. */
export function platformWords(): { system: string; reveal: string; logIn: string } {
  const platform = window.desktop.window.platform;
  if (platform === "macos") return { system: "macOS", reveal: "Show in Finder", logIn: "log in to your Mac" };
  if (platform === "windows")
    return { system: "Windows", reveal: "Show in File Explorer", logIn: "sign in to Windows" };
  return { system: "your desktop", reveal: "Open folder", logIn: "log in" };
}
