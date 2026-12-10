"use client";

import type { HTMLAttributes, ReactNode } from "react";
import styles from "./badge.module.css";

export type BadgeTone = "neutral" | "success" | "info" | "warning" | "danger";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeColor = "teal" | "sky" | "orchid" | "violet" | "rose" | "amber";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  icon?: ReactNode;
  /** A small status dot in the tone colour. Ignored when an icon is set. */
  dot?: boolean;
  /** Categorical colour from the shared tone family, for labels such as method tags. Overrides tone. */
  color?: BadgeColor;
  /** Draws a hairline border in the tone colour. */
  outline?: boolean;
  /** Fully rounded ends instead of the default soft corners. */
  pill?: boolean;
}

/** Fork (MOTION.md): a still label. A new text or icon swaps at once; only the tone colours transition, in CSS. */
export function Badge({ tone = "neutral", size = "md", icon, dot = false, color, outline = false, pill = false, className, children, ...props }: BadgeProps) {
  const text = typeof children === "string" || typeof children === "number" ? String(children) : null;
  const mark = icon ? styles.withIcon : dot ? styles.withDot : undefined;
  const classes = [styles.badge, styles[tone], color ? styles[color] : undefined, styles[size], mark, outline ? styles.outline : undefined, pill ? styles.pill : undefined, className].filter(Boolean).join(" ");
  return <span {...props} className={classes}>
    <span className={styles.body}>
      <span className={styles.content}>
        {!icon && dot ? <span className={styles.icon} aria-hidden="true"><span className={styles.dot} /></span> : null}
        {icon ? <span className={styles.icon} aria-hidden="true"><span className={styles.glyph}>{icon}</span></span> : null}
        {text === null ? children : <span className={styles.label}><span className={styles.text}>{text}</span></span>}
      </span>
    </span>
  </span>;
}

export default Badge;
