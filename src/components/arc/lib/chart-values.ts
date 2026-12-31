const LARGEST = 1e150;
/** The ends of the JavaScript date range. */
const LAST_TIME = 8.64e15;
const scientific = new Intl.NumberFormat("en-US", { notation: "scientific", maximumFractionDigits: 2 });

/** False for NaN, the infinities, and numbers too large to draw. */
export const canDraw = (value: number) => Math.abs(value) <= LARGEST;
/** The value to draw: zero when it cannot be drawn. Say so with `leftOut`. */
export const drawn = (value: number) => canDraw(value) ? value : 0;
export const isTime = (time: number) => Math.abs(time) <= LAST_TIME;

/** The smallest distance between two ends of an axis that floating point can still divide into clean steps. */
export const smallestSpan = (low: number, high: number) => Math.max(Math.abs(low), Math.abs(high)) * 1e-9;

/** The multiples of `step` from low to high, at most `limit` of them. */
export function ticksBetween(low: number, high: number, step: number, limit: number): number[] {
  const first = Math.ceil(low / step - 1e-6), count = Math.min(limit, Math.floor(high / step + 1e-6) - first + 1);
  if (!(count > 0)) return [];
  const ticks = Array.from({ length: count }, (_, index) => Number(((first + index) * step).toPrecision(12)) || 0);
  return ticks.filter((value, index) => index === 0 || value > ticks[index - 1]!);
}

/** Formats a number, and switches to 1E20 where the plain form would run past the chart. */
export const readable = (value: number, format: Intl.NumberFormat) => Number.isFinite(value) && Math.abs(value) >= 1e15 ? scientific.format(value) : format.format(value);

/** The line under a chart that says what it does not show, such as "2 values can't be drawn and show as zero." Empty when nothing is missing. */
export const leftOut = (count: number, one: string, other: string, zero = false) => count === 0 ? ""
  : `${count.toLocaleString("en-US")} ${count === 1 ? one : other} can't be drawn and ${zero ? count === 1 ? "shows as zero" : "show as zero" : count === 1 ? "is left out" : "are left out"}.`;
