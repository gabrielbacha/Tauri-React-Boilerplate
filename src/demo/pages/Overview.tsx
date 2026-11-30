import ArrowRight from "lucide-react/dist/esm/icons/arrow-right.mjs";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.mjs";
import { useState } from "react";

import { AvatarGroup } from "@/components/arc/avatar-group/avatar-group";
import { Avatar } from "@/components/arc/avatar/avatar";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";

import {
  COMPANIES,
  NEEDS_ATTENTION,
  OVERVIEW_STATS,
  PEOPLE,
  PROJECTS,
  RECENT_ACTIVITY,
  REVENUE_MONTHS,
  type OverviewRange,
} from "../data";
import { isDemoSlug } from "../demo-route";
import {
  Columns,
  DemoFrame,
  Mark,
  Progress,
  Section,
  SectionLink,
  StatGrid,
  StatusGlyph,
  compactMoney,
  money,
  ui,
  useDemoNavigate,
} from "../ui";

import styles from "./Overview.module.css";

const RANGES: { value: OverviewRange; label: string }[] = [
  { value: "3M", label: "3M" },
  { value: "6M", label: "6M" },
  { value: "12M", label: "12M" },
];
const MONTHS: Record<OverviewRange, number> = { "3M": 3, "6M": 6, "12M": 12 };

const fullName = (first: string): string => PEOPLE.find((person) => person.name.startsWith(`${first} `))?.name ?? first;

export default function Overview() {
  const go = useDemoNavigate();
  const [range, setRange] = useState<OverviewRange>("12M");
  const data = REVENUE_MONTHS.slice(-MONTHS[range]).map(([label, axisLabel, current, previous]) => ({
    key: label,
    label,
    axisLabel,
    values: { current, previous },
  }));
  // The four in-flight projects due soonest, as the demo lists them.
  const inFlight = PROJECTS.filter((project) => project.status === "In progress" || project.status === "In review")
    .toSorted((a, b) => Date.parse(`${a.due} 2026`) - Date.parse(`${b.due} 2026`))
    .slice(0, 4);

  return (
    <DemoFrame
      actions={
        <SegmentedControl
          label="Range"
          options={RANGES}
          value={range}
          onValueChange={(value) => setRange(value as OverviewRange)}
        />
      }
    >
      <StatGrid stats={OVERVIEW_STATS[range]} />

      <Columns wide>
        <Section title="Recurring revenue" meta={`${data[0].label} to ${data[data.length - 1].label}`}>
          <LineChart
            label="Recurring revenue"
            categoryLabel="Month"
            height={260}
            data={data}
            series={[
              { key: "current", label: "This year", area: true },
              { key: "previous", label: "Last year", dashed: true, color: "var(--text-muted)" },
            ]}
            formatValue={(value) => money(value)}
            formatTick={compactMoney}
          />
        </Section>

        <Section title="Needs attention" count={NEEDS_ATTENTION.length}>
          <div className={ui.list}>
            {NEEDS_ATTENTION.map((item) => (
              <button
                key={item.company}
                type="button"
                className={ui.row}
                onClick={() => {
                  if (isDemoSlug(item.to)) go(item.to);
                }}
              >
                <Mark company={item.company} />
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>{COMPANIES[item.company].name}</span>
                  <span className={ui.rowMeta}>{item.detail}</span>
                </span>
                <span className={ui.rowAction}>
                  {item.action}
                  <ChevronRight aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </Section>
      </Columns>

      <Columns>
        <Section
          title="Projects in flight"
          actions={<SectionLink onClick={() => go("projects")}>All projects</SectionLink>}
        >
          <div className={ui.list}>
            {inFlight.map((project) => (
              <button key={project.name} type="button" className={ui.row} onClick={() => go("projects")}>
                <StatusGlyph status={project.status} progress={project.progress} />
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>{project.name}</span>
                  <span className={ui.rowMeta}>Due {project.due}</span>
                </span>
                <span className={styles.meter}>
                  <Progress value={project.progress} />
                  <span className={ui.muted}>{project.progress}%</span>
                </span>
                <AvatarGroup size="sm" max={3} members={project.team.map((name) => ({ name }))} />
              </button>
            ))}
          </div>
        </Section>

        <Section title="Recent activity" actions={<SectionLink onClick={() => go("activity")}>View all</SectionLink>}>
          <ul className={[ui.list, styles.events].join(" ")}>
            {RECENT_ACTIVITY.map((event) => (
              <li key={event.text} className={[ui.row, styles.event].join(" ")}>
                {event.actor ? (
                  <Avatar name={fullName(event.actor)} size="sm" />
                ) : (
                  <span className={styles.system} aria-hidden="true">
                    <ArrowRight />
                  </span>
                )}
                <span className={ui.rowText}>
                  <span className={styles.eventText}>
                    {event.actor ? <strong>{event.actor}</strong> : null} {event.text}
                  </span>
                </span>
                <span className={ui.muted}>{event.time}</span>
              </li>
            ))}
          </ul>
        </Section>
      </Columns>
    </DemoFrame>
  );
}
