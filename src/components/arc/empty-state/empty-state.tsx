import type { ReactNode } from "react";
import { Folder } from "lucide-react";
import styles from "./empty-state.module.css";

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
  /** Optional accessible label for the state region. */
  label?: string;
}

/** Fork (MOTION.md): a still state. The icon has no entrance, and a new icon, title or description replaces the old one at once (no crossfade, blur or height spring). */
export function EmptyState({ title, description, action, icon, className, label }: EmptyStateProps) {
  const glyph = icon ?? <Folder width={24} height={24} strokeWidth={1.5} />;
  return <section className={[styles.root, className].filter(Boolean).join(" ")} aria-label={label}>
    <div className={styles.icon} aria-hidden="true"><span className={styles.glyph}>{glyph}</span></div>
    <div className={styles.frame}>
      <div className={styles.copy}>
        <h3><span className={styles.line}>{title}</span></h3>
        <p><span className={styles.line}>{description}</span></p>
      </div>
    </div>
    {action && <div className={styles.action}>{action}</div>}
  </section>;
}

export default EmptyState;
