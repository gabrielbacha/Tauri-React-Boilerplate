import type { ButtonHTMLAttributes, ReactNode } from "react";

import styles from "./NavItem.module.css";

/** A sidebar row: an icon, a label and an optional count, highlighted when it is the current page or section. */
export default function NavItem({
  icon,
  trailing,
  active = false,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; trailing?: ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      className={[styles.item, className].filter(Boolean).join(" ")}
      data-active={active}
      aria-current={active ? "page" : undefined}
      {...props}
    >
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className={styles.label}>{children}</span>
      {trailing === undefined ? null : <span className={styles.trailing}>{trailing}</span>}
    </button>
  );
}
