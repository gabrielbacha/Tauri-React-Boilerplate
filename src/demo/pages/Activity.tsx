import type { LucideIcon } from "lucide-react";
import Building2 from "lucide-react/dist/esm/icons/building-2.mjs";
import Code from "lucide-react/dist/esm/icons/code.mjs";
import CreditCard from "lucide-react/dist/esm/icons/credit-card.mjs";
import FolderKanban from "lucide-react/dist/esm/icons/folder-kanban.mjs";
import ShieldAlert from "lucide-react/dist/esm/icons/shield-alert.mjs";
import Users from "lucide-react/dist/esm/icons/users.mjs";
import { useEffect, useState } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import { Switch } from "@/components/arc/switch/switch";
import { notify } from "@/utils/notify";

import {
  ACTIVITY_DAYS,
  COMPANIES,
  LIVE_EVENTS,
  type ActivityCategory,
  type ActivityEvent,
  type CompanyId,
} from "../data";
import { DemoFrame, DemoSearch, Mark, matches, ui } from "../ui";

import styles from "./pages.module.css";

const CATEGORIES: ActivityCategory[] = ["Customers", "Billing", "Team", "Security", "Developers", "Projects"];
/** How often Live adds an event, in milliseconds. */
const LIVE_INTERVAL = 4000;

const SYSTEM_ICON: Record<ActivityCategory, LucideIcon> = {
  Billing: CreditCard,
  Security: ShieldAlert,
  Customers: Building2,
  Team: Users,
  Developers: Code,
  Projects: FolderKanban,
};

const companyByName = (name: string): CompanyId | undefined =>
  (Object.keys(COMPANIES) as CompanyId[]).find((id) => COMPANIES[id].name === name);

/** One event, as Arc's demo feed row: who or what, the text, what it is about, and when. */
function Event({ event }: { event: ActivityEvent }) {
  const System = SYSTEM_ICON[event.category];
  const company = event.subject ? companyByName(event.subject) : undefined;
  return (
    <li className={styles.event}>
      <span className={styles.eventLead}>
        {event.actor ? (
          <Avatar name={event.actor} size="sm" />
        ) : (
          <span className={styles.system} aria-hidden="true">
            <System />
          </span>
        )}
      </span>
      <span className={styles.eventBody}>
        <span className={styles.eventText}>
          {event.actor ? <span className={styles.actor}>{event.actor} </span> : null}
          {event.text}
        </span>
        {event.detail ? <span className={styles.eventDetail}>{event.detail}</span> : null}
      </span>
      {event.subject ? (
        <button
          type="button"
          className={styles.target}
          onClick={() => notify.info(`${event.subject} is not part of the demo.`)}
        >
          {company ? <Mark company={company} size={16} /> : <FolderKanban aria-hidden="true" />}
          <span>{event.subject}</span>
        </button>
      ) : null}
      <span className={styles.eventTime}>{event.time}</span>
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
        <label className={styles.live}>
          <span>Live</span>
          <Switch aria-label="Live updates" checked={live} onCheckedChange={setLive} />
        </label>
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
      <div className={styles.activityFeed}>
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
      </div>
      {days.length === 0 ? <p className={ui.empty}>No activity matches these filters.</p> : null}
    </DemoFrame>
  );
}
