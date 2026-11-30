import type { ButtonHTMLAttributes, ReactNode } from "react";

import styles from "./NavItem.module.css";

/** A sidebar row: an icon and a label, highlighted when it is the current page or section. */
export default function NavItem({
  icon,
  active = false,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; active?: boolean }) {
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
    </button>
  );
}
