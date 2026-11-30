import type { ReactElement, ReactNode } from "react";

import styles from "./DemoPanel.module.css";

/** One showcase section: a title row and its content, open on the content panel. */
export default function DemoPanel({
  title,
  description,
  wide,
  children,
}: {
  title: string;
  description: string;
  wide?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <section className={styles.panel} data-wide={wide || undefined} aria-label={title}>
      <header className={styles.header}>
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      {children}
    </section>
  );
}
