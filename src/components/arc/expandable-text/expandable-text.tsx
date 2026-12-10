"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { AnimationEvent, CSSProperties, FocusEvent, HTMLAttributes, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./expandable-text.module.css";

/**
 * Long text clamped to a few lines with a soft fade over the last one. Read more opens it to its full height, and Show less closes it again,
 * bringing the start of the text back into view when it had scrolled away. The toggle only appears when the text
 * really overflows its lines, and stays correct as the width or font changes.
 * Fork (MOTION.md): the height animates like the accordion, in CSS keyframes between two measured variables (220ms open, 160ms close),
 * instead of a 400 to 600ms JS-driven glide; the fade is a fixed mask and the labels swap with an opacity crossfade only.
 */
export interface ExpandableTextProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The text. Plain strings, paragraphs, and inline links all work; the whole text stays available to screen readers while clamped. */
  children: ReactNode;
  /** How many lines show while collapsed. */
  lines?: number;
  /** Controlled open state. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Toggle label while collapsed. */
  moreLabel?: string;
  /** Toggle label while open. */
  lessLabel?: string;
}

type Phase = "open" | "closed" | "opening" | "closing";

const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ExpandableText({ children, lines = 3, expanded: expandedProp, defaultExpanded = false, onExpandedChange, moreLabel = "Read more", lessLabel = "Show less", className, style, ...props }: ExpandableTextProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultExpanded);
  const expanded = expandedProp ?? uncontrolled;
  // Long text is the common case, so the server renders the toggle and the first measurement removes it when the text fits.
  const [overflowing, setOverflowing] = useState(true);
  // The clamp only changes once a move ends, so the height can be read before anything lifts.
  const [phase, setPhase] = useState<Phase>(expanded ? "open" : "closed");
  const [range, setRange] = useState({ from: 0, to: 0 });
  const contentId = useId();
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const clampHeight = useRef(0);
  const lastExpanded = useRef(expanded);

  // The probe is exactly `lines` lines tall in the text's own line height, so fonts, sizes, and wrapping never need to be computed by hand.
  useLayoutEffect(() => {
    const probeNode = probe.current, innerNode = inner.current;
    if (!probeNode || !innerNode) return;
    const measure = () => {
      clampHeight.current = probeNode.getBoundingClientRect().height;
      setOverflowing(innerNode.getBoundingClientRect().height > clampHeight.current + 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(probeNode);
    observer.observe(innerNode);
    return () => observer.disconnect();
  }, [lines]);

  // Animate whenever the open state changes, from the toggle or a controlled prop. A change mid-flight starts from the current height.
  useLayoutEffect(() => {
    if (lastExpanded.current === expanded) return;
    lastExpanded.current = expanded;
    const node = content.current, innerNode = inner.current;
    if (!node || !innerNode || !overflowing || prefersReduced()) { setPhase(expanded ? "open" : "closed"); return; }
    const full = innerNode.getBoundingClientRect().height;
    const clamp = Math.min(clampHeight.current, full);
    setRange({ from: node.getBoundingClientRect().height, to: expanded ? full : clamp });
    setPhase(expanded ? "opening" : "closing");
  }, [expanded, overflowing]);

  const onAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    setPhase(expanded ? "open" : "closed");
  };

  const setExpanded = (next: boolean) => {
    if (next === expanded) return;
    // Closing from far down the page would leave the reader below the text; bring its start back into view as it closes.
    const node = root.current;
    if (!next && node && node.getBoundingClientRect().top < 0) node.scrollIntoView({ block: "start", behavior: prefersReduced() ? "auto" : "smooth" });
    if (expandedProp === undefined) setUncontrolled(next);
    onExpandedChange?.(next);
  };

  // A link or button hidden below the clamp opens the text when it receives keyboard focus.
  const onFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    props.onFocusCapture?.(event);
    if (expanded || !overflowing || event.target === content.current || !content.current?.contains(event.target)) return;
    const box = content.current?.getBoundingClientRect(), target = event.target.getBoundingClientRect();
    if (box && target.bottom > box.bottom + 1) setExpanded(true);
  };

  const moving = phase === "opening" || phase === "closing";
  const clamped = phase === "closed" && overflowing;
  const masked = overflowing && (phase === "closed" || phase === "closing");
  const vars = { ...style, "--expandable-text-lines": lines, "--expandable-text-from": `${range.from}px`, "--expandable-text-to": `${range.to}px` } as CSSProperties;
  return <div {...props} ref={root} onFocusCapture={onFocusCapture} className={[styles.root, className].filter(Boolean).join(" ")} style={vars}>
    <div
      ref={content}
      id={contentId}
      className={styles.content}
      data-clamped={clamped ? "" : undefined}
      data-masked={masked ? "" : undefined}
      data-phase={moving ? phase : undefined}
      onAnimationEnd={onAnimationEnd}
    >
      <span ref={probe} className={styles.probe} aria-hidden="true" />
      <div ref={inner} className={styles.inner}>{children}</div>
    </div>
    {overflowing && <button type="button" className={styles.toggle} aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded(!expanded)}>
      {/* Both labels share one grid cell, so the button keeps the wider width and the chevron never jumps as they crossfade. */}
      <span className={styles.labels}>
        <span className={styles.label} data-active={!expanded || undefined} aria-hidden={expanded || undefined}>{moreLabel}</span>
        <span className={styles.label} data-active={expanded || undefined} aria-hidden={!expanded || undefined}>{lessLabel}</span>
      </span>
      <span className={styles.icon} aria-hidden="true">
        <ChevronDown width={16} height={16} strokeWidth={1.75} />
      </span>
    </button>}
  </div>;
}

export default ExpandableText;
