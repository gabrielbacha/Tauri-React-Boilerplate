import { useEffect, useRef, useState } from "react";

/** How long an action may run before it shows a busy state. Most IPC calls finish well inside this. */
export const BUSY_DELAY_MS = 150;
/** Once shown, a busy state stays this long, so it never blinks on and off. */
export const BUSY_MIN_MS = 300;

/**
 * Follows `active`, but turns on only after `delay` and then stays on for at least `minimum`.
 * Use it for what people see (a spinner, a hidden label). Keep blocking input and `aria-busy` on `active` itself.
 */
export function useDelayedFlag(active: boolean, delay = BUSY_DELAY_MS, minimum = BUSY_MIN_MS): boolean {
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (active && !shown) {
      const timer = setTimeout(() => {
        shownAt.current = performance.now();
        setShown(true);
      }, delay);
      return () => clearTimeout(timer);
    }
    if (!active && shown) {
      const remaining = minimum - (performance.now() - shownAt.current);
      if (remaining <= 0) {
        setShown(false);
        return undefined;
      }
      const timer = setTimeout(() => setShown(false), remaining);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [active, delay, minimum, shown]);

  return shown;
}
