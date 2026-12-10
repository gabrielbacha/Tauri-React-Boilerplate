"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./text-shimmer.module.css";

/**
 * A calm light sweep across a short status line, such as "Thinking" or "Generating summary", to show that work is ongoing.
 * The band uses the current text color over a muted base. When `active` turns false the text settles to solid.
 * A changed label replaces the old one at once. The component sets `aria-busy`; announce completion from your own live region.
 *
 * Fork (MOTION.md): the sweep is one CSS `background-position` loop. No motion values, no per-frame JavaScript, no width
 * spring and no blur on a label change. A tiny IntersectionObserver pauses the loop while the line is off screen, and
 * `prefers-reduced-motion` stops it.
 */
export interface TextShimmerProps {
  /** The status text. Keep it to one short line. */
  children: string;
  /** Sweep while work is ongoing. Defaults to true. */
  active?: boolean;
  /** Seconds for one sweep across the text. Defaults to 1.8. */
  duration?: number;
  as?: "span" | "p" | "div" | "h2" | "h3" | "h4";
  className?: string;
  id?: string;
}
export function TextShimmer({ children, active = true, duration = 1.8, as = "span", className, id }: TextShimmerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const Tag = as;

  // Pauses the CSS loop while the line is off screen. Written straight to the DOM, so scrolling never re-renders React.
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) delete node.dataset.offscreen; else node.dataset.offscreen = "";
    }, { rootMargin: "64px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <Tag id={id} className={[styles.shimmer, className].filter(Boolean).join(" ")} data-state={active ? "active" : "idle"} aria-busy={active || undefined} style={{ "--ts-duration": `${duration}s` } as CSSProperties}>
    <span ref={ref} className={styles.stage}><span className={styles.label}>{children}</span></span>
  </Tag>;
}

export default TextShimmer;
