import type { ReactElement, ReactNode } from "react";

import type { SettingId } from "@/settings/settings-navigation";

import styles from "./Settings.module.css";

export function SettingsSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <section className={styles.section}>
      <h2 className="visually-hidden">{title}</h2>
      {action ? <div className={styles.sectionActions}>{action}</div> : null}
      <div className={styles.rows}>{children}</div>
    </section>
  );
}

export function SettingRow({
  settingId,
  title,
  description,
  children,
}: {
  settingId: SettingId;
  title: string;
  description: string;
  children: ReactNode;
}): ReactElement {
  return (
    <div id={`setting-${settingId}`} tabIndex={-1} className={styles.row}>
      <div className={styles.rowText}>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}
