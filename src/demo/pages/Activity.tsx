import Bell from "lucide-react/dist/esm/icons/bell.mjs";
import { useEffect, useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import { Switch } from "@/components/arc/switch/switch";

import { ACTIVITY_DAYS, LIVE_EVENTS, type ActivityCategory, type ActivityEvent } from "../data";
import { DemoFrame, DemoSearch, matches, toneColor, ui } from "../ui";

import styles from "./pages.module.css";

const CATEGORIES: ActivityCategory[] = ["Customers", "Billing", "Team", "Security", "Developers", "Projects"];
/** How often Live adds an event, in milliseconds. */
const LIVE_INTERVAL = 4000;

function Event({ event }: { event: ActivityEvent }) {
  return (
    <li className={styles.event}>
      {event.actor ? (
        <Avatar name={event.actor} size="sm" />
      ) : (
        <span className={styles.system} aria-hidden="true">
          <Bell />
        </span>
      )}
      <span className={styles.eventBody}>
        <span>
          {event.actor ? <strong>{event.actor}</strong> : null} {event.text}
        </span>
        {event.detail ? <span className={ui.muted}>{event.detail}</span> : null}
      </span>
      <span className={styles.eventSide}>
        {event.subject ? (
          <span className={styles.subject}>
            <span className={styles.subjectDot} style={{ background: toneColor(event.subjectTone ?? "sky") }} />
            {event.subject}
          </span>
        ) : null}
        <span className={ui.muted}>{event.time}</span>
      </span>
    </li>
  );
}

export default function Activity() {
  const [live, setLive] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState<ActivityEvent[]>([]);

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      setAdded((current) => [
        { ...LIVE_EVENTS[current.length % LIVE_EVENTS.length], id: `live-${current.length}`, time: "Just now" },
        ...current,
      ]);
    }, LIVE_INTERVAL);
    return () => window.clearInterval(timer);
  }, [live]);

  const days = ACTIVITY_DAYS.map((day, index) => ({
    day: day.day,
    events: (index === 0 ? [...added, ...day.events] : day.events).filter(
      (event) =>
        (categories.length === 0 || categories.includes(event.category)) &&
        matches(query, event.actor ?? "", event.text, event.detail ?? "", event.subject ?? ""),
    ),
  })).filter((day) => day.events.length > 0);

  return (
    <DemoFrame
      actions={
        <span className={styles.live}>
          {live ? <span className={styles.pulse} aria-hidden="true" /> : null}
          <Switch label="Live" checked={live} onCheckedChange={setLive} />
        </span>
      }
      below={
        <>
          <ChipGroup
            label="Filter by type"
            multiple
            options={CATEGORIES.map((value) => ({ value, label: value }))}
            value={categories}
            onValueChange={setCategories}
          />
          <DemoSearch label="Search activity" value={query} onValueChange={setQuery} />
        </>
      }
    >
      {days.map((day) => (
        <section key={day.day} className={styles.day} aria-label={day.day}>
          <h2 className={styles.dayTitle}>{day.day}</h2>
          <ul className={styles.feed}>
            {day.events.map((event) => (
              <Event key={event.id ?? `${event.text}-${event.time}`} event={event} />
            ))}
          </ul>
        </section>
      ))}
      {days.length === 0 ? <p className={ui.empty}>No activity matches these filters.</p> : null}
    </DemoFrame>
  );
}
