import styles from "./metric-card.module.css";
export interface MetricCardProps { label: string; value: number; suffix?: string; context: string; change?: string }

const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, numberingSystem: "latn" });

/** Fork (MOTION.md): a still card. The value no longer counts up, and label, change and context swap at once without a blur or width spring. */
export function MetricCard({ label, value, suffix, context, change }: MetricCardProps) {
  return <article className={styles.card}>
    <div className={styles.top}><span>{label}</span>{change && <small data-trend={/^[+]/.test(change) ? "up" : /^[-−]/.test(change) ? "down" : undefined}>{change}</small>}</div>
    <span className={styles.value}>{format.format(value)}{suffix}</span>
    <p>{context}</p>
  </article>;
}
