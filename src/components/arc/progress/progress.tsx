"use client";

import { Check } from "lucide-react";
import styles from "./progress.module.css";

export interface ProgressProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  value?: number;
  max?: number;
  label?: string;
  showValue?: boolean;
}

/**
 * Fork (MOTION.md): the fill moves with a CSS transform transition (160ms); the label and the count change at once (no
 * blur crossfade or counted number); the completion check pops in with a short CSS scale.
 */
export function Progress({ value = 0, max = 100, label, showValue = false, className, style, ...props }: ProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const safeValue = Math.min(Math.max(value, 0), safeMax);
  const percentage = Math.round((safeValue / safeMax) * 100);
  const complete = percentage >= 100;
  const classes = [styles.progress, className].filter(Boolean).join(" ");
  return <div {...props} style={{ ...style, ["--progress-offset" as string]: `${Math.min(percentage, 100) - 100}%` }} className={classes} data-complete={complete ? "" : undefined} role="progressbar" aria-label={label ?? "Progress"} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={safeValue} aria-valuetext={`${percentage}%`}>
    {(label || showValue) ? <div className={styles.meta}>
      {label ? <span className={styles.label}>{label}</span> : <span />}
      {showValue ? <span className={styles.value}>
        {complete && <span className={styles.done}><Check size={14} strokeWidth={1.75} aria-hidden="true" /></span>}
        <span className={styles.count}>{percentage}%</span>
      </span> : null}
    </div> : null}
    {/* The fill slides in from the left instead of scaling, so its rounded end keeps its shape at every value. */}
    <div className={styles.track}><span className={styles.fill} /></div>
  </div>;
}

export default Progress;
