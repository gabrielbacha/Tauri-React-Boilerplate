"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, CSSProperties, KeyboardEvent, ReactNode } from "react";
import { ChevronDown as NavArrowDown } from "lucide-react";
import styles from "./expandable-card.module.css";

export interface ExpandableCardProps extends Omit<ComponentPropsWithoutRef<"article">, "title" | "children" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd" | "onDragOver" | "onDragLeave" | "onDragEnter" | "onDragExit" | "onDrop"> {
  title: string;
  description?: string;
  children: ReactNode;
  defaultExpanded?: boolean;
  /** Collapsed width cap in px. The card is centered and never wider than its container. Fills the container when omitted. */
  width?: number;
  /** Expanded width cap in px, so the card can grow sideways into more room. Defaults to `width`. */
  expandedWidth?: number;
}

/**
 * Fork (MOTION.md): the card no longer morphs its width and height on a spring. The details open like the accordion: the
 * panel height is measured once per toggle into a CSS variable and CSS keyframes animate to and from it (220ms open,
 * 160ms close). A wider `expandedWidth` applies at once. The description changes without a word stagger.
 */
export function ExpandableCard({ title, description, children, defaultExpanded = false, width, expandedWidth, className, style, onKeyDown, ...rest }: ExpandableCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  // Set on the first toggle, so a card that starts open or closed renders still.
  const [toggled, setToggled] = useState(false);
  const [panelHeight, setPanelHeight] = useState(0);
  // The room the card can use, measured from its centering track. Until it is known, CSS caps the width.
  const [room, setRoom] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setRoom(track.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  const openCap = expandedWidth ?? width;
  const fit = (cap: number | undefined) => room === null ? undefined : Math.min(room, cap ?? room);
  const boxWidth = fit(expanded ? openCap : width);
  // The details are laid out at their final width the whole time, so the measured height is the open height.
  const innerWidth = fit(openCap);

  // Caps for the first paint, before the room is measured.
  const capVars = { "--expandable-card-width": width ? `${width}px` : undefined, "--expandable-card-expanded-width": openCap ? `${openCap}px` : undefined, "--expandable-card-panel-height": `${panelHeight}px` } as CSSProperties;

  const toggle = (next: boolean) => {
    // The inner content is always laid out (the closed panel only clips it), so its height is ready before the state changes.
    setPanelHeight(innerRef.current?.offsetHeight ?? 0);
    setToggled(true);
    setExpanded(next);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== "Escape" || !expanded) return;
    event.preventDefault();
    toggle(false);
    triggerRef.current?.focus();
  };

  return <div ref={trackRef} className={styles.track}>
    <article
      {...rest}
      className={[styles.card, className].filter(Boolean).join(" ")}
      data-expanded={expanded}
      data-measured={room === null ? undefined : ""}
      style={{ ...style, ...capVars, width: boxWidth }}
      onKeyDown={handleKeyDown}
    >
      <button ref={triggerRef} type="button" className={styles.trigger} aria-expanded={expanded} aria-controls={panelId} onClick={() => toggle(!expanded)}>
        <span className={styles.copy}><strong>{title}</strong>{description && <span className={styles.description}>{description}</span>}</span>
        <span className={styles.arrow}><NavArrowDown width={18} height={18} aria-hidden="true" /></span>
      </button>
      {/* The panel stays mounted so its height can be measured and the close can animate; inert keeps closed details out of reach. */}
      <div id={panelId} className={styles.panel} inert={!expanded} data-state={expanded ? "open" : "closed"} data-animate={toggled || undefined}>
        <div ref={innerRef} className={styles.panelInner} style={innerWidth === undefined ? undefined : { width: innerWidth - 2 }}>{children}</div>
      </div>
    </article>
  </div>;
}

export default ExpandableCard;
