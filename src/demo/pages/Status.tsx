import BellRing from "lucide-react/dist/esm/icons/bell-ring.mjs";
import CircleCheck from "lucide-react/dist/esm/icons/circle-check.mjs";
import { useState } from "react";

import { Button } from "@/components/arc/button/button";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import { notify } from "@/utils/notify";

import { INCIDENTS, LATENCY, OUTAGE_DAYS, SERVICES } from "../data";
import { Columns, DemoFrame, Section, Tabs, ui } from "../ui";

import styles from "./pages.module.css";

type Percentile = "median" | "p95";
const DAYS = 90;

function UptimeBars({ name, incidents }: { name: string; incidents: number[] }) {
  const outages = OUTAGE_DAYS[name] ?? [];
  return (
    <span className={styles.uptime} aria-hidden="true">
      {Array.from({ length: DAYS }, (_, day) => (
        <span key={day} data-state={outages.includes(day) ? "outage" : incidents.includes(day) ? "degraded" : "up"} />
      ))}
    </span>
  );
}

export default function Status() {
  const [percentile, setPercentile] = useState<Percentile>("median");

  return (
    <DemoFrame
      actions={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => notify.success("You'll get an email when something changes.")}
        >
          <BellRing aria-hidden="true" />
          Subscribe
        </Button>
      }
    >
      <div className={styles.banner} role="status">
        <CircleCheck aria-hidden="true" />
        <span className={[ui.cellText, styles.bannerText].join(" ")}>
          <span className={styles.bannerTitle}>All systems operational</span>
          <span className={ui.muted}>Checked 1 minute ago</span>
        </span>
      </div>

      <Section title="Services" meta="Last 90 days">
        <ul className={styles.services}>
          {SERVICES.map((service) => (
            <li key={service.name} className={styles.service}>
              <span className={styles.serviceHead}>
                <span>{service.name}</span>
                <span className={ui.muted}>
                  Operational <span className={styles.uptimeValue}>{service.uptime}%</span>
                </span>
              </span>
              <UptimeBars name={service.name} incidents={service.incidents} />
            </li>
          ))}
        </ul>
        <p className={styles.legend}>
          <span>90 days ago</span>
          <span className={styles.legendKeys}>
            <span data-state="up">Operational</span>
            <span data-state="degraded">Degraded</span>
            <span data-state="outage">Outage</span>
          </span>
          <span>Today</span>
        </p>
      </Section>

      <Columns wide>
        <Section
          title="API latency"
          meta="Last 14 days"
          actions={
            <Tabs
              label="Percentile"
              value={percentile}
              onValueChange={setPercentile}
              options={[
                { value: "median", label: "Median" },
                { value: "p95", label: "95th" },
              ]}
            />
          }
        >
          <LineChart
            label="API latency"
            categoryLabel="Day"
            unit="ms"
            height={220}
            legend={false}
            hiddenSeries={[percentile === "median" ? "p95" : "median"]}
            data={LATENCY.map(([label, axisLabel, median, p95]) => ({
              key: label,
              label,
              axisLabel,
              values: { median, p95 },
            }))}
            series={[
              { key: "median", label: "Median", area: true },
              { key: "p95", label: "95th percentile", area: true, color: "var(--tone-amber)" },
            ]}
            formatTick={(value) => `${value} ms`}
          />
        </Section>

        <Section title="Past incidents" count={INCIDENTS.length}>
          <ul className={ui.list}>
            {INCIDENTS.map((incident) => (
              <li key={incident.title} className={ui.row}>
                <span className={styles.resolved} aria-hidden="true" />
                <span className={ui.rowText}>
                  <span className={ui.rowTitle}>{incident.title}</span>
                  <span className={ui.rowMeta}>
                    {incident.service} · Resolved after {incident.duration}
                  </span>
                </span>
                <span className={ui.muted}>{incident.date}</span>
              </li>
            ))}
          </ul>
        </Section>
      </Columns>
    </DemoFrame>
  );
}
