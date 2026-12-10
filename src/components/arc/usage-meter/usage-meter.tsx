"use client";

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { CircleAlert, TriangleAlert } from "lucide-react";
import styles from "./usage-meter.module.css";

export interface UsageMeterSegment {
  /** Stable identity. Keep it the same while the value changes, so the segment slides instead of being replaced. */
  id: string;
  label: string;
  value: number;
}

/** Use a usage meter for a fixed allowance, such as storage or seats, when people need to see what takes the space and how close they are to the limit. */
export interface UsageMeterProps {
  /** What is measured, such as "Workspace storage". */
  label: string;
  /** Used amounts in display order. Up to four read clearly. */
  segments: UsageMeterSegment[];
  /** The plan limit, in the same unit as the segments. */
  limit: number;
  unit?: string;
  /** Digits after the decimal point. */
  decimals?: number;
  freeLabel?: string;
  overLabel?: string;
  /** Share of the limit at which the meter warns that it is almost full. */
  warnAt?: number;
}

/** A segment stops two pixels short of the next, so neighbours read apart without an outline. */
const GAP = 2;
const formats = new Map<number, Intl.NumberFormat>();
function formatNumber(value: number, decimals: number) {
  let format = formats.get(decimals);
  if (!format) { format = new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }); formats.set(decimals, format); }
  return format.format(value);
}

type Status = "ok" | "near" | "over";

/** The plan status as a compact mark. Fork (MOTION.md): it sizes itself and its words and icon change at once. */
function StatusBadge({ status, text }: { status: Status; text: string }) {
  const Icon = status === "over" ? TriangleAlert : CircleAlert;
  return <span className={styles.badge} data-status={status}>
    <span className={styles.badgeInner}>
      {status !== "ok" && <span className={styles.badgeIcon}><Icon size={14} strokeWidth={2} aria-hidden="true" /></span>}
      <span className={styles.swapText}>{text}</span>
    </span>
  </span>;
}

/**
 * Fork (MOTION.md): no number roll, text blur swap, width spring or reveal on scroll. Segments and the limit marker move
 * with a CSS transform transition (160ms); every number and label changes at once.
 */
export function UsageMeter({ label, segments, limit, unit = "", decimals = 1, freeLabel = "Free", overLabel = "Over limit", warnAt = .9 }: UsageMeterProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const hatchId = `hatch${titleId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const round = (value: number) => Math.round(value * 10 ** decimals) / 10 ** decimals;
  const total = round(segments.reduce((sum, segment) => sum + segment.value, 0));
  const free = round(Math.max(0, limit - total)), over = round(Math.max(0, total - limit));
  const status: Status = total > limit ? "over" : total >= limit * warnAt ? "near" : "ok";
  const format = (value: number) => `${value.toFixed(decimals)}${unit ? ` ${unit}` : ""}`;
  const limitText = format(limit).replace(/\.0+(?= |$)/, "");

  // The track width is measured so each segment can stop GAP pixels short of the next.
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = trackRef.current;
    if (!node) return;
    setWidth(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The bar spans the limit, or everything used once that is more.
  const span = Math.max(limit, total, 1e-6);
  const limitX = Math.round((limit / span) * width);
  const starts = segments.map((_, index) => segments.slice(0, index).reduce((sum, segment) => sum + segment.value, 0));
  const segmentStyle = (index: number): CSSProperties => {
    const x = (starts[index]! / span) * width;
    const size = (segments[index]!.value / span) * width, rest = width - x - size;
    const scale = width ? Math.max(0, size - Math.min(GAP, size, Math.max(0, rest))) / width : 0;
    return { transform: `translateX(${x}px) scaleX(${scale})` };
  };

  // Hover previews a category, focus previews it too, and a press pins it until pressed again or Escape.
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [roving, setRoving] = useState(0);
  const items = [...segments.map(segment => ({ id: segment.id, label: segment.label, value: segment.value })), { id: "free", label: status === "over" ? overLabel : freeLabel, value: status === "over" ? over : free }];
  const active = hovered ?? focused ?? pinned;
  const activeItem = items.find(item => item.id === active) ?? null;
  const legend = useRef<HTMLDivElement>(null);

  const idAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect?.width) return null;
    const at = ((clientX - rect.left) / rect.width) * Math.max(limit, total);
    // Past the limit the hatch stands for the overage, so pointing there highlights it rather than the category beneath.
    if (at > limit) return "free";
    let end = 0;
    for (const segment of segments) { end += segment.value; if (at <= end) return segment.id; }
    return "free";
  };
  const onTrackMove = (event: PointerEvent<HTMLDivElement>) => { if (event.pointerType === "mouse") setHovered(idAt(event.clientX)); };
  const onTrackTap = (event: PointerEvent<HTMLDivElement>) => { if (event.pointerType !== "mouse") { const id = idAt(event.clientX); setPinned(current => current === id ? null : id); } };
  const onLegendKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { if (pinned || focused) { event.preventDefault(); setPinned(null); } return; }
    const next = ({ ArrowRight: roving + 1, ArrowDown: roving + 1, ArrowLeft: roving - 1, ArrowUp: roving - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + items.length) % items.length;
    setRoving(index);
    legend.current?.querySelectorAll<HTMLButtonElement>("button")[index]?.focus();
  };

  const headline = activeItem ? activeItem.value : total;
  const share = activeItem ? Math.round((activeItem.value / limit) * 100) : 0;
  const caption = !activeItem ? `${unit} of ${limitText} used` : activeItem.id === "free" ? `${unit} ${status === "over" ? "over the limit" : "free"}` : `${unit} in ${activeItem.label} · ${share}% of plan`;
  const badge = status === "over" ? `${format(over)} over` : status === "near" ? "Almost full" : `${format(free)} free`;
  const summary = `${label}: ${format(total)} of ${limitText} used. ${segments.map(segment => `${segment.label} ${format(segment.value)}`).join(", ")}. ${status === "over" ? `Over the limit by ${format(over)}.` : `${format(free)} free${status === "near" ? ", almost full" : ""}.`}`;
  // Status changes are announced, and so is a growing overage; routine changes inside a status stay quiet.
  const notice = status === "over" ? `over:${over}` : status;
  const [announced, setAnnounced] = useState({ notice, message: "" });
  if (announced.notice !== notice) setAnnounced({ notice, message: status === "over" ? `Over the plan limit by ${format(over)}.` : status === "near" ? `Almost full. ${format(free)} free.` : `Under the limit. ${format(free)} free.` });

  return <div className={styles.meter} role="group" aria-labelledby={titleId} data-status={status}>
    <div className={styles.top}>
      <span id={titleId} className={styles.title}>{label}</span>
      <StatusBadge status={status} text={badge} />
    </div>
    <p className={styles.total}>
      <span className={styles.srOnly}>{format(total)} of {limitText} used</span>
      <span className={styles.amount} aria-hidden="true">{formatNumber(headline, decimals)}</span>
      <span className={styles.caption} aria-hidden="true"><span className={styles.swapText}>{caption}</span></span>
    </p>
    <div className={styles.bar}>
      <div ref={trackRef} className={styles.track} data-over={total > limit ? "" : undefined} role="img" aria-label={summary} data-active={active ?? undefined} onPointerMove={onTrackMove} onPointerLeave={() => setHovered(null)} onPointerUp={onTrackTap}>
        {/* Segments mount once the track is measured, so they start in place instead of sliding in from zero. */}
        {width > 0 && segments.map((segment, index) => <span key={segment.id} className={styles.segment} data-index={index} data-highlight={active ? active === segment.id ? "on" : "off" : undefined} style={segmentStyle(index)} />)}
        {/* Past the limit the bar is struck through: the overflow keeps its colours, hatched so it reads as over without colour. */}
        <svg className={styles.overflow} data-highlight={active ? active === "free" ? "on" : "off" : undefined} style={{ clipPath: `inset(0 0 0 ${limitX + GAP}px)` }} aria-hidden="true" focusable="false">
          <defs><pattern id={hatchId} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={2.5} height={6} className={styles.hatch} /></pattern></defs>
          <rect className={styles.overTint} width="100%" height="100%" />
          <rect width="100%" height="100%" fill={`url(#${hatchId})`} />
        </svg>
      </div>
      {width > 0 && <span className={styles.limit} data-over={total > limit ? "" : undefined} style={{ transform: `translateX(${limitX}px)` }} aria-hidden="true" />}
    </div>
    <div ref={legend} className={styles.legend} role="group" aria-label={`${label} by category`} onKeyDown={onLegendKey}>
      {items.map((item, index) => {
        const warning = item.id === "free" && status === "over";
        return <button key={item.id} type="button" className={styles.item} data-highlight={active ? active === item.id ? "on" : "off" : undefined} aria-pressed={pinned === item.id} aria-label={`${item.label}, ${format(item.value)}`} tabIndex={index === roving ? 0 : -1}
          onClick={() => { setRoving(index); setPinned(current => current === item.id ? null : item.id); }}
          onFocus={() => { setRoving(index); setFocused(item.id); }} onBlur={() => setFocused(null)}
          onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(item.id); }} onPointerLeave={event => { if (event.pointerType === "mouse") setHovered(null); }}>
          <span className={styles.itemHead}>
            <span className={styles.key} aria-hidden="true">
              {warning
                ? <span className={styles.keyIcon}><TriangleAlert size={12} strokeWidth={2} /></span>
                : <span className={styles.swatch} data-index={item.id === "free" ? "free" : index} />}
            </span>
            <span className={styles.itemLabel}><span className={styles.swapText}>{item.label}</span></span>
          </span>
          <span className={styles.itemValue}><span className={styles.number}>{formatNumber(item.value, decimals)}</span>{unit && <span className={styles.itemUnit}>{unit}</span>}</span>
        </button>;
      })}
    </div>
    <p className={styles.srOnly} aria-live="polite" aria-atomic="true">{announced.message}</p>
  </div>;
}

export default UsageMeter;
