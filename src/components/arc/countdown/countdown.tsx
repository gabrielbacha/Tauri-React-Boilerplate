"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type Ref, type RefObject } from "react";
import styles from "./countdown.module.css";

export type CountdownUnit = "days" | "hours" | "minutes" | "seconds";

/** Use a countdown for a fixed moment people wait for: a launch, a live event, or a deadline. */
export interface CountdownProps {
  /**
   * The moment to count down to. A number is epoch milliseconds, a Date is used as is, and an ISO string with `Z` or an offset
   * such as `2026-10-06T10:00:00-07:00` is exact. A string without an offset is wall time in `timeZone`, or UTC when no zone is given,
   * so the result never depends on the visitor's own time zone.
   */
  target: Date | number | string;
  /** IANA zone for a target string without an offset, such as "America/Los_Angeles". Daylight saving is resolved for the target date. */
  timeZone?: string;
  /** Units to show, largest first. The largest unit absorbs the rest, so hours can pass 24 when days are left out. */
  units?: CountdownUnit[];
  /** Large digits with unit labels, or one compact line for banners and table cells. */
  variant?: "large" | "compact";
  /** Shown once the target passes. Fork (MOTION.md): it replaces the digits at once. */
  completeLabel?: ReactNode;
  /** Fires once, the moment the countdown reaches zero while mounted. It fires on time even when the tab is hidden. */
  onComplete?: () => void;
  /** Accessible name, such as "Keynote starts in". */
  label?: string;
  /** Clock source in epoch milliseconds. Pass a server-synced clock when the visitor's device time cannot be trusted. */
  clock?: () => number;
  ref?: Ref<HTMLDivElement>;
  className?: string;
}

const DEFAULT_UNITS: CountdownUnit[] = ["days", "hours", "minutes", "seconds"];
const SECONDS: Record<CountdownUnit, number> = { days: 86_400, hours: 3_600, minutes: 60, seconds: 1 };
/** How far each unit counts before carrying into the next, when a larger unit is shown. */
const LIMIT: Record<CountdownUnit, number> = { days: Infinity, hours: 24, minutes: 60, seconds: 60 };
const NAMES: Record<CountdownUnit, [string, string, string]> = { days: ["Days", "d", "day"], hours: ["Hours", "h", "hour"], minutes: ["Minutes", "m", "minute"], seconds: ["Seconds", "s", "second"] };
const MAX_TIMEOUT = 2_147_483_647;
const systemClock = () => Date.now();

/** Offset of a zone from UTC at an instant, in milliseconds. */
function zoneOffset(epoch: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(epoch));
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - Math.floor(epoch / 1000) * 1000;
}

/** Resolves a countdown target to epoch milliseconds without ever reading the device's own time zone. */
export function toEpoch(target: Date | number | string, timeZone?: string) {
  if (typeof target === "number") return target;
  if (target instanceof Date) return target.getTime();
  const wall = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(target.trim());
  if (!wall) return Date.parse(target);
  const utc = Date.UTC(+wall[1]!, +wall[2]! - 1, +wall[3]!, +(wall[4] ?? 0), +(wall[5] ?? 0), +(wall[6] ?? 0));
  if (!timeZone) return utc;
  // Two passes settle the offset across a daylight saving change.
  const guess = utc - zoneOffset(utc, timeZone);
  return utc - zoneOffset(guess, timeZone);
}

/** Whole seconds left, split across the units on show. */
function partsFor(seconds: number, units: CountdownUnit[]) {
  return units.map((unit, index) => ({ unit, value: index === 0 ? Math.floor(seconds / SECONDS[unit]) : Math.floor(seconds / SECONDS[unit]) % LIMIT[unit] }));
}

const subscribeVisibility = (notify: () => void) => { document.addEventListener("visibilitychange", notify); return () => document.removeEventListener("visibilitychange", notify); };

/** True while the element is on screen. */
function useOnScreen(node: RefObject<HTMLElement | null>) {
  // Without IntersectionObserver the clock simply always runs.
  const [visible, setVisible] = useState(() => typeof window !== "undefined" && typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const element = node.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, [node]);
  return visible;
}

/**
 * Fork (MOTION.md): the digits change at once each second (no rolling wheels or stagger), the finished label replaces
 * them without a size morph or blur, and the live dot no longer pulses. The clock still ticks only while on screen.
 */
export function Countdown({ target, timeZone, units = DEFAULT_UNITS, variant = "large", completeLabel = "Live now", onComplete, label = "Time remaining", clock = systemClock, ref, className }: CountdownProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement);
  const end = toEpoch(target, timeZone);
  const valid = Number.isFinite(end);
  const shownUnits = units.length ? [...units].sort((a, b) => SECONDS[b] - SECONDS[a]) : DEFAULT_UNITS;

  // The clock only ticks while the countdown is on screen and the tab is visible; coming back reads the clock again, so nothing drifts.
  const pageVisible = useSyncExternalStore(subscribeVisibility, () => document.visibilityState === "visible", () => true);
  const inView = useOnScreen(root);
  const running = pageVisible && inView && valid;
  const [now, setNow] = useState<number | null>(null);
  const clockRef = useRef(clock);
  useLayoutEffect(() => { clockRef.current = clock; });
  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = clockRef.current();
      setNow(time);
      const left = end - time;
      // Wake just after the next whole second, aligned to the target rather than to when the page loaded.
      if (left > 0) timer = setTimeout(tick, (left % 1000 || 1000) + 8);
    };
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [end, running]);

  // Completion is armed separately, so it lands on time even while ticking is paused.
  useEffect(() => {
    if (!valid) return;
    const left = end - clockRef.current();
    if (left <= 0) return;
    const timer = setTimeout(() => setNow(clockRef.current()), Math.min(MAX_TIMEOUT, left + 8));
    return () => clearTimeout(timer);
  }, [end, valid]);

  const left = now === null || !valid ? null : Math.max(0, end - now);
  const complete = left === 0;
  const onCompleteRef = useRef(onComplete);
  useLayoutEffect(() => { onCompleteRef.current = onComplete; });
  const wasRunning = useRef<number | null>(null);
  useEffect(() => {
    if (left === null) return;
    if (left > 0) { wasRunning.current = end; return; }
    if (wasRunning.current === end) { wasRunning.current = null; onCompleteRef.current?.(); }
  }, [end, left]);

  const seconds = left === null ? 0 : Math.ceil(left / 1000);
  const parts = partsFor(seconds, shownUnits);
  const pending = left === null;
  const compact = variant === "compact";

  const spoken = complete ? (typeof completeLabel === "string" ? completeLabel : "Complete") : pending ? "" : parts.filter((part, index) => part.value > 0 || index === parts.length - 1).filter(part => seconds < 60 || part.unit !== "seconds").map(part => `${part.value} ${part.value === 1 ? NAMES[part.unit][2] : `${NAMES[part.unit][2]}s`}`).join(", ");

  return <div ref={root} className={[styles.countdown, className].filter(Boolean).join(" ")} data-variant={variant} data-complete={complete || undefined} data-pending={pending || undefined} role="timer" aria-label={label}>
    <div className={styles.shell}>
      <div className={styles.content} aria-hidden="true">
        {complete
          ? <span className={styles.done}><span className={styles.pulse} />{completeLabel}</span>
          : <span className={styles.units}>
            {parts.map((part, group) => <span key={part.unit} className={styles.unit}>
              {!compact && group > 0 && <span className={styles.colon}>:</span>}
              <span className={styles.group}>
                <span className={styles.number}>{String(part.value).padStart(2, "0")}</span>
                <span className={styles.name}>{NAMES[part.unit][compact ? 1 : 0]}</span>
              </span>
            </span>)}
          </span>}
      </div>
    </div>
    <span className={styles.srOnly}>{spoken}</span>
  </div>;
}

export default Countdown;
