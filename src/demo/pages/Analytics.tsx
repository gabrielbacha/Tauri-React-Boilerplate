import { useState } from "react";

import { Badge } from "@/components/arc/badge/badge";
import { BarChart } from "@/components/arc/bar-chart/bar-chart";
import { Button } from "@/components/arc/button/button";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import { Sparkline } from "@/components/arc/sparkline/sparkline";
import { notify } from "@/utils/notify";

import {
  ANALYTICS_RANGES,
  ANALYTICS_STATS,
  EXPANSION,
  FUNNEL,
  MOVEMENT_WEEKS,
  PLAN_WEEKS,
  expansionTrend,
  type AnalyticsRange,
} from "../data";
import { CompanyCell, Columns, DemoFrame, Section, StatGrid, Tabs, compactMoney, money, ui } from "../ui";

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

  return (
    <DemoFrame
      actions={
        <>
          <Tabs
            label="Range"
            value={range}
            onValueChange={setRange}
            options={ANALYTICS_RANGES.map(({ value, label }) => ({ value, label }))}
          />
          <Button type="button" variant="secondary" size="sm" onClick={() => notify.success("Report exported.")}>
            Export
          </Button>
        </>
      }
    >
      <StatGrid stats={ANALYTICS_STATS[range]} />

      <Columns wide>
        <Section title="Revenue by plan" meta="Weekly recurring revenue">
          <LineChart
            label="Revenue by plan"
            categoryLabel="Week"
            height={260}
            data={PLAN_DATA}
            series={PLAN_SERIES}
            formatValue={(value) => money(value)}
            formatTick={compactMoney}
          />
        </Section>

        <Section title="Trial to paid" meta={period}>
          <ol className={styles.funnel}>
            {FUNNEL.map((step, index) => (
              <li key={step.label} className={styles.funnelStep}>
                <span className={styles.funnelHead}>
                  <span>{step.label}</span>
                  <span>
                    {step.value}
                    {index > 0 ? (
                      <span className={ui.muted}> · {Math.round((step.value / FUNNEL[index - 1].value) * 100)}%</span>
                    ) : null}
                  </span>
                </span>
                <span className={styles.funnelBar}>
                  <span style={{ transform: `scaleX(${step.value / top})` }} />
                </span>
              </li>
            ))}
          </ol>
          <p className={ui.muted}>
            {Math.round((FUNNEL[FUNNEL.length - 1].value / top) * 100)}% of trials became paying customers.
          </p>
        </Section>
      </Columns>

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
            period="Sep 1 to Nov 24, 2026"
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

        <Section title="Top expansion" meta="Added MRR this quarter">
          <div className={styles.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Trend</th>
                  <th className={ui.end}>Added</th>
                </tr>
              </thead>
              <tbody>
                {EXPANSION.map((item) => (
                  <tr key={item.company}>
                    <td>
                      <CompanyCell company={item.company} detail={item.plan} />
                    </td>
                    <td>
                      <Sparkline
                        data={expansionTrend(item.seed)}
                        label={`${item.plan} trend`}
                        width={80}
                        height={24}
                        tone="success"
                      />
                    </td>
                    <td className={ui.end}>
                      <span className={ui.cellText}>
                        <span>+{money(item.amount)}</span>
                        <span>
                          <Badge size="sm" tone="success">
                            {item.growth}%
                          </Badge>
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </Columns>
    </DemoFrame>
  );
}
