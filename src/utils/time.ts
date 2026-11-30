const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const absolute = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const STEPS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["minute", 60],
  ["hour", 60],
  ["day", 24],
  ["week", 7],
  ["month", 4.35],
  ["year", 12],
];

/** "just now", "5 minutes ago", "yesterday", in the user's language. `now` is for tests. */
export function relativeTime(iso: string, now = Date.now()): string {
  const seconds = (new Date(iso).getTime() - now) / 1000;
  if (!Number.isFinite(seconds)) return "";
  if (Math.abs(seconds) < 45) return "just now";
  let value = seconds / 60;
  for (let index = 0; index < STEPS.length; index++) {
    const [unit] = STEPS[index];
    const next = STEPS[index + 1];
    if (!next || Math.abs(value) < next[1]) return relative.format(Math.round(value), unit);
    value /= next[1];
  }
  return relative.format(Math.round(value), "year");
}

/** The full date and time, for a tooltip or a value that needs to be exact. */
export function absoluteTime(iso: string): string {
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? absolute.format(date) : "";
}
