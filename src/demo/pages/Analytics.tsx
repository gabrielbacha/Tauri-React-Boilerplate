import Download from "lucide-react/dist/esm/icons/download.mjs";
import { useState } from "react";

import { BarChart } from "@/components/arc/bar-chart/bar-chart";
import { Button } from "@/components/arc/button/button";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import { notify } from "@/utils/notify";

import {
  ANALYTICS_RANGES,
  ANALYTICS_STATS,
  COMPANIES,
  EXPANSION,
  FUNNEL,
  MOVEMENT_WEEKS,
  PLAN_WEEKS,
  expansionTrend,
  type AnalyticsRange,
} from "../data";
import {
  CompanyCell,
  Columns,
  DemoFrame,
  Section,
  StatGrid,
  TableSparkline,
  Tabs,
  compactMoney,
  money,
  ui,
} from "../ui";

import styles from "./pages.module.css";

type Movement = "new" | "churned";

const PLAN_SERIES = [
  { key: "enterprise", label: "Enterprise", color: "var(--tone-violet)", area: true },
  { key: "scale", label: "Scale", color: "var(--tone-sky)" },
  { key: "growth", label: "Growth", color: "var(--tone-teal)" },
  { key: "starter", label: "Starter", color: "var(--tone-amber)" },
];
const PLAN_DATA = PLAN_WEEKS.map(([week, axis, starter, growth, scale, enterprise]) => ({
  key: week,
  label: week,
  axisLabel: axis,
  values: { starter, growth, scale, enterprise },
}));

export default function Analytics() {
  const [range, setRange] = useState<AnalyticsRange>("90d");
  const [movement, setMovement] = useState<Movement>("new");
  const period = ANALYTICS_RANGES.find((item) => item.value === range)?.period ?? "";
  const top = FUNNEL[0].value;
  const latest = PLAN_WEEKS[PLAN_WEEKS.length - 1];
  const total = latest[2] + latest[3] + latest[4] + latest[5];
  const convert = Math.round((FUNNEL[FUNNEL.length - 1].value / top) * 100);

  return (
    <DemoFrame
      actions={
        <Button type="button" variant="ghost" size="sm" onClick={() => notify.success("Report exported.")}>
          <Download aria-hidden="true" />
          <span className={ui.hideNarrow}>Export</span>
        </Button>
      }
      below={
        <>
          <Tabs
            label="Range"
            value={range}
            onValueChange={setRange}
            options={ANALYTICS_RANGES.map(({ value, label }) => ({ value, label }))}
          />
          <span className={ui.muted}>{period}</span>
        </>
      }
    >
      <StatGrid stats={ANALYTICS_STATS[range]} />

      <Section title="Recurring revenue by plan" meta={compactMoney(total)}>
        <LineChart
          label="Recurring revenue by plan"
          categoryLabel="Week"
          height={280}
          data={PLAN_DATA}
          series={PLAN_SERIES}
          formatValue={(value) => money(value)}
          formatTick={compactMoney}
        />
      </Section>

      <Columns>
        <Section
          title="Revenue movement"
          actions={
            <Tabs
              label="Movement"
              value={movement}
              onValueChange={setMovement}
              options={[
                { value: "new", label: "New" },
                { value: "churned", label: "Churned" },
              ]}
            />
          }
        >
          <BarChart
            label={movement === "new" ? "New recurring revenue" : "Churned recurring revenue"}
            period={period}
            averageLabel="Weekly average"
            categoryLabel="Week"
            showAverage
            height={200}
            formatValue={(value) => money(value)}
            data={MOVEMENT_WEEKS.map((week) => ({
              key: week.week,
              label: week.week,
              axisLabel: week.axis,
              value: week[movement],
            }))}
          />
        </Section>

        <Section title="Trial to paid" meta={`${convert}% convert`}>
          <ol className={styles.funnel}>
            {FUNNEL.map((step, index) => (
              <li key={step.label} className={styles.funnelStep}>
                <span className={styles.funnelHead}>
                  <span>{step.label}</span>
                  <span>
                    {step.value}
                    {index > 0 ? (
                      <span className={ui.muted}>
                        {" "}
                        {Math.round((step.value / FUNNEL[index - 1].value) * 100)}% of previous
                      </span>
                    ) : null}
                  </span>
                </span>
                <span className={styles.funnelBar}>
                  <span style={{ transform: `scaleX(${step.value / top})` }} />
                </span>
              </li>
            ))}
          </ol>
        </Section>
      </Columns>

      <Section title="Top expansion" meta="Added MRR this quarter">
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th style={{ width: "38%" }}>Account</th>
                <th data-hide="sm">Plan</th>
                <th className={ui.end}>Expansion</th>
                <th data-hide="sm" className={ui.end}>
                  Seat growth
                </th>
                <th data-hide="md" style={{ width: 110 }}>
                  Seats
                </th>
              </tr>
            </thead>
            <tbody>
              {EXPANSION.map((item) => (
                <tr key={item.company}>
                  <td>
                    <div className={ui.primaryCell}>
                      <CompanyCell company={item.company} />
                      <div className={ui.mobileLine}>
                        <span>{item.plan}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.growth}% seats</span>
                      </div>
                    </div>
                  </td>
                  <td data-hide="sm">{item.plan}</td>
                  <td className={ui.end}>
                    <span className={styles.gain}>+{money(item.amount)}</span>
                  </td>
                  <td data-hide="sm" className={ui.end}>
                    {item.growth}%
                  </td>
                  <td data-hide="md">
                    <TableSparkline data={expansionTrend(item.seed)} label={`${COMPANIES[item.company].name} seats`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </DemoFrame>
  );
}
