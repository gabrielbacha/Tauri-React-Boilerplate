"use client";

import { useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { Check, Info as InfoCircle, TriangleAlert as WarningTriangle, CircleX as XmarkCircle, X } from "lucide-react";
import styles from "./alert.module.css";

export type AlertTone = "info" | "success" | "warning" | "danger";
export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  /** Controls presence. Fork (MOTION.md): the alert mounts with a short fade and unmounts at once (no height collapse). */
  open?: boolean;
  /** Shows a dismiss button. An uncontrolled alert hides itself, then calls this. */
  onDismiss?: () => void;
}

const icons = { info: InfoCircle, success: Check, warning: WarningTriangle, danger: XmarkCircle };

/** Fork (MOTION.md): the icon, title and details change at once; no blur crossfade or height spring. */
function AlertBox({ tone = "info", title, children, className, onDismiss, ...props }: Omit<AlertProps, "open">) {
  const Icon = icons[tone];
  const hasDetails = children !== undefined && children !== null && children !== false && children !== "";
  return <div {...props} className={[styles.alert, styles[tone], className].filter(Boolean).join(" ")} role={tone === "danger" ? "alert" : "status"}>
    <span className={styles.icon}><Icon width={18} height={18} aria-hidden="true"/></span>
    <div className={styles.copy}>
      <strong className={styles.title}>{title}</strong>
      {hasDetails && <p className={styles.description}>{children}</p>}
    </div>
    {onDismiss && <button type="button" className={styles.dismiss} aria-label={`Dismiss: ${title}`} onClick={onDismiss}><X width={16} height={16} strokeWidth={1.75} aria-hidden="true"/></button>}
  </div>;
}

export function Alert({ open, onDismiss, ...props }: AlertProps) {
  const [dismissed, setDismissed] = useState(false);
  const isOpen = open ?? !dismissed;
  // An alert that is open on the first render shows without an entrance; one that appears later fades in.
  const [wasHidden, setWasHidden] = useState(!isOpen);
  if (!isOpen && !wasHidden) setWasHidden(true);
  if (open === undefined && !onDismiss) return <AlertBox {...props}/>;
  const dismiss = onDismiss && (() => { if (open === undefined) { setDismissed(true); onDismiss(); } else onDismiss(); });
  if (!isOpen) return null;
  return <div className={[styles.presence, wasHidden ? styles.enter : ""].filter(Boolean).join(" ")}>
    <AlertBox {...props} onDismiss={dismiss}/>
  </div>;
}

export default Alert;
