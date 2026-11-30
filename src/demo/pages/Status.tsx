import Activity from "lucide-react/dist/esm/icons/activity.mjs";
import BellRing from "lucide-react/dist/esm/icons/bell-ring.mjs";
import CircleAlert from "lucide-react/dist/esm/icons/circle-alert.mjs";
import TriangleAlert from "lucide-react/dist/esm/icons/triangle-alert.mjs";
import { useState } from "react";

import { Button } from "@/components/arc/button/button";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import { notify } from "@/utils/notify";

import { INCIDENTS, LATENCY, OUTAGE_DAYS, SERVICES } from "../data";
import { DemoFrame, Section, Tabs } from "../ui";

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
      <div className={styles.overall} role="status">
        <Activity aria-hidden="true" />
        <span className={styles.overallText}>All systems operational</span>
        <span className={styles.updated}>Checked 2 minutes ago</span>
      </div>

      <Section title="Services" meta="Last 90 days">
        <ul className={styles.services}>
          {SERVICES.map((service) => (
            <li key={service.name} className={styles.service}>
              <span className={styles.serviceHead}>
                <span className={styles.serviceName}>{service.name}</span>
                <span className={styles.readout}>
                  <span>Operational</span>
                  <span className={styles.uptimeValue}>{service.uptime}%</span>
                </span>
              </span>
              <UptimeBars name={service.name} incidents={service.incidents} />
            </li>
          ))}
        </ul>
      </Section>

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

      <Section title="Past incidents">
        <ul className={styles.incidents}>
          {INCIDENTS.map((incident) => {
            const Icon = incident.severity === "outage" ? CircleAlert : TriangleAlert;
            return (
              <li key={incident.title}>
                <button
                  type="button"
                  className={styles.incident}
                  onClick={() => notify.info(`${incident.title}: resolved after ${incident.duration}.`)}
                >
                  <Icon aria-hidden="true" data-severity={incident.severity} />
                  <span className={styles.incidentTitle}>{incident.title}</span>
                  <span className={styles.incidentMeta}>{incident.service}</span>
                  <span className={styles.incidentWhen}>
                    {incident.date} · {incident.duration}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Section>
    </DemoFrame>
  );
}
