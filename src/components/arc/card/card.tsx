"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useCallback, useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./card.module.css";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  title: string;
  description?: string;
  media?: ReactNode;
  action?: ReactNode;
  /** A small leading visual for the footer, such as the owner's avatar. */
  avatar?: ReactNode;
  /** Who the card belongs to, such as the owner's name. */
  meta?: ReactNode;
  /** A short status under the meta, such as "Updated 2 hours ago". Announced politely when it changes. */
  status?: string;
  /** Content for a quick look. When set, the whole card opens a larger view in a dialog; Escape or the close control closes it. */
  details?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Fork: a subtle border and shadow change on hover, for cards that open something. Off by default; never lifts or zooms. */
  interactive?: boolean;
}

/**
 * Fork (MOTION.md): a card is a still surface. No hover lift, shadow swap or photo zoom by default (`interactive` brings back
 * a quiet hover), the status swaps without a word stagger, and the quick look is a plain dialog that fades and scales in
 * from .98 instead of a shared-layout morph out of the card.
 */
export function Card({ title, description, media, action, avatar, meta, status, details, open: openProp, defaultOpen = false, onOpenChange, interactive, children, className, ...props }: CardProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = details ? openProp ?? uncontrolled : false;
  const setOpen = useCallback((next: boolean) => { if (openProp === undefined) setUncontrolled(next); onOpenChange?.(next); }, [openProp, onOpenChange]);

  const footer = avatar || meta || status || action ? <div className={styles.footer}>
    {avatar || meta || status ? <div className={styles.byline}>
      {avatar ? <span className={styles.avatar}>{avatar}</span> : null}
      <span className={styles.bylineText}>{meta ? <span className={styles.meta}>{meta}</span> : null}{status ? <span className={styles.status} role="status"><span className={styles.line}>{status}</span></span> : null}</span>
    </div> : null}
    {action ? <div className={styles.action}>{action}</div> : null}
  </div> : null;

  const card = <article
    {...props}
    className={[styles.card, interactive || details ? styles.interactive : "", className].filter(Boolean).join(" ")}
  >
    {media ? <div className={styles.media}><div className={styles.zoom}>{media}</div></div> : null}
    <div className={styles.content}>
      <h3 className={styles.title}>{details ? <Dialog.Trigger asChild><button type="button" className={styles.trigger}>{title}</button></Dialog.Trigger> : title}</h3>
      {description ? <p className={styles.description}>{description}</p> : null}
      {children}
      {footer}
    </div>
  </article>;

  if (!details) return card;

  return <Dialog.Root open={open} onOpenChange={setOpen}>
    {card}
    <Dialog.Portal>
      <Dialog.Overlay className={styles.overlay} />
      <Dialog.Content className={styles.panel} {...(description ? {} : { "aria-describedby": undefined })}>
        {media ? <div className={styles.media}><div className={styles.zoom}>{media}</div></div> : null}
        <span className={styles.closeSlot}><Dialog.Close asChild><button type="button" className={styles.close} aria-label="Close quick look"><X width={16} height={16} strokeWidth={1.75} aria-hidden="true" /></button></Dialog.Close></span>
        <div className={styles.content}>
          <Dialog.Title asChild><h2 className={styles.title}>{title}</h2></Dialog.Title>
          {description ? <Dialog.Description asChild><p className={styles.description}>{description}</p></Dialog.Description> : null}
          {children}
          {footer}
          <div className={styles.details}>{details}</div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
