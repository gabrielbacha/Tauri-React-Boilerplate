import { useMemo, useState } from "react";

import { ActivityHeatmap } from "@/components/arc/activity-heatmap/activity-heatmap";
import type { ActivityDay } from "@/components/arc/activity-heatmap/activity-heatmap";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { Badge } from "@/components/arc/badge/badge";
import { BarChart } from "@/components/arc/bar-chart/bar-chart";
import type { BarChartDatum } from "@/components/arc/bar-chart/bar-chart";
import { BrushChart } from "@/components/arc/brush-chart/brush-chart";
import type { BrushChartAnnotation, BrushChartDatum } from "@/components/arc/brush-chart/brush-chart";
import { Button } from "@/components/arc/button/button";
import { DonutChart } from "@/components/arc/donut-chart/donut-chart";
import type { DonutChartDatum } from "@/components/arc/donut-chart/donut-chart";
import { Gauge } from "@/components/arc/gauge/gauge";
import type { GaugeThreshold } from "@/components/arc/gauge/gauge";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import type { LineChartDatum, LineChartSeries } from "@/components/arc/line-chart/line-chart";
import { Ridgeline } from "@/components/arc/ridgeline/ridgeline";
import type { RidgelineSeries } from "@/components/arc/ridgeline/ridgeline";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { SlopeChart } from "@/components/arc/slope-chart/slope-chart";
import type { SlopeItem } from "@/components/arc/slope-chart/slope-chart";
import { Sparkline } from "@/components/arc/sparkline/sparkline";
import { Streamgraph } from "@/components/arc/streamgraph/streamgraph";
import type { StreamgraphDatum, StreamgraphSeries } from "@/components/arc/streamgraph/streamgraph";
import { Treemap } from "@/components/arc/treemap/treemap";
import type { TreemapNode } from "@/components/arc/treemap/treemap";
import { WaffleChart } from "@/components/arc/waffle-chart/waffle-chart";
import type { WaffleCategory } from "@/components/arc/waffle-chart/waffle-chart";

import { DemoStage } from "../DemoStage";
import { tw } from "../tw";

const SPARKLINE_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const GAUGE_THRESHOLDS: GaugeThreshold[] = [
  { from: 0, tone: "success", label: "Healthy" },
  { from: 70, tone: "warning", label: "Elevated" },
  { from: 90, tone: "danger", label: "Critical" },
];

type GaugePresetKey = "idle" | "steady" | "busy" | "critical";

const GAUGE_PRESETS: Record<GaugePresetKey, { value: number; detail: string }> = {
  idle: { value: 28, detail: "4 of 16 workers active" },
  steady: { value: 62, detail: "10 of 16 workers active" },
  busy: { value: 84, detail: "Auto-scaling queued" },
  critical: { value: 96, detail: "Peak load across clusters" },
};

type CounterWindow = "monthly" | "quarterly" | "annual";

const COUNTER_PRESETS: Record<CounterWindow, { revenue: number; retention: number; deployments: number }> = {
  monthly: { revenue: 84250, retention: 96.4, deployments: 1420 },
  quarterly: { revenue: 268900, retention: 97.1, deployments: 4380 },
  annual: { revenue: 1142000, retention: 98.3, deployments: 18940 },
};

type BarRangeKey = "this-week" | "last-week";

const BAR_DATASETS: Record<BarRangeKey, { period: string; data: BarChartDatum[] }> = {
  "this-week": {
    period: "Nov 21–27, 2026",
    data: [
      { key: "mon", label: "Monday, Nov 21", axisLabel: "M", value: 52 },
      { key: "tue", label: "Tuesday, Nov 22", axisLabel: "T", value: 68 },
      { key: "wed", label: "Wednesday, Nov 23", axisLabel: "W", value: 74 },
      { key: "thu", label: "Thursday, Nov 24", axisLabel: "T", value: 46 },
      { key: "fri", label: "Friday, Nov 25", axisLabel: "F", value: 89 },
      { key: "sat", label: "Saturday, Nov 26", axisLabel: "S", value: 61 },
      { key: "sun", label: "Sunday, Nov 27", axisLabel: "S", value: 58 },
    ],
  },
  "last-week": {
    period: "Nov 14–20, 2026",
    data: [
      { key: "mon", label: "Monday, Nov 14", axisLabel: "M", value: 38 },
      { key: "tue", label: "Tuesday, Nov 15", axisLabel: "T", value: 44 },
      { key: "wed", label: "Wednesday, Nov 16", axisLabel: "W", value: 62 },
      { key: "thu", label: "Thursday, Nov 17", axisLabel: "T", value: 71 },
      { key: "fri", label: "Friday, Nov 18", axisLabel: "F", value: 53 },
      { key: "sat", label: "Saturday, Nov 19", axisLabel: "S", value: 41 },
      { key: "sun", label: "Sunday, Nov 20", axisLabel: "S", value: 35 },
    ],
  },
};

function buildDeterministicHeatmapDays(totalDays: number): ActivityDay[] {
  const endEpoch = Date.UTC(2026, 10, 27);
  const msPerDay = 86_400_000;
  const days: ActivityDay[] = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const dt = new Date(endEpoch - i * msPerDay);
    const iso = dt.toISOString().slice(0, 10);
    const dayOfWeek = dt.getUTCDay();
    const wave = Math.sin(i * 0.27) + Math.cos(i * 0.11);
    const hash = (i * 37 + dayOfWeek * 13) % 19;
    const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.45 : 1;
    const raw = Math.max(0, Math.round((wave * 3 + hash * 0.65) * weekendFactor));
    days.push({ date: iso, count: raw > 1 ? raw : 0 });
  }
  return days;
}

const HEATMAP_YEAR = buildDeterministicHeatmapDays(365);
const HEATMAP_HALF = HEATMAP_YEAR.slice(-182);

const LINE_SERIES: LineChartSeries[] = [
  { key: "active", label: "Active users", area: true },
  { key: "signups", label: "New signups", area: false },
  { key: "target", label: "Target", dashed: true, area: false },
];

type LineRangeKey = "14d" | "30d" | "90d";

const LINE_DATASETS: Record<LineRangeKey, LineChartDatum[]> = {
  "14d": [
    { key: "d1", label: "Nov 14", axisLabel: "Nov 14", values: { active: 3200, signups: 840, target: 3500 } },
    { key: "d2", label: "Nov 16", values: { active: 3480, signups: 920, target: 3550 } },
    { key: "d3", label: "Nov 18", axisLabel: "Nov 18", values: { active: 3710, signups: 1080, target: 3600 } },
    { key: "d4", label: "Nov 20", values: { active: 3590, signups: 990, target: 3650 } },
    { key: "d5", label: "Nov 22", axisLabel: "Nov 22", values: { active: 4020, signups: 1210, target: 3700 } },
    { key: "d6", label: "Nov 24", values: { active: 4310, signups: 1340, target: 3750 } },
    { key: "d7", label: "Nov 27", axisLabel: "Nov 27", values: { active: 4680, signups: 1490, target: 3800 } },
  ],
  "30d": [
    { key: "d1", label: "Oct 29", axisLabel: "Oct 29", values: { active: 2650, signups: 690, target: 3000 } },
    { key: "d2", label: "Nov 03", values: { active: 2910, signups: 760, target: 3150 } },
    { key: "d3", label: "Nov 08", axisLabel: "Nov 08", values: { active: 3180, signups: 880, target: 3300 } },
    { key: "d4", label: "Nov 13", values: { active: 3490, signups: 940, target: 3450 } },
    { key: "d5", label: "Nov 18", axisLabel: "Nov 18", values: { active: 3740, signups: 1120, target: 3600 } },
    { key: "d6", label: "Nov 23", values: { active: 4190, signups: 1290, target: 3700 } },
    { key: "d7", label: "Nov 27", axisLabel: "Nov 27", values: { active: 4680, signups: 1490, target: 3800 } },
  ],
  "90d": [
    { key: "d1", label: "Sep 01", axisLabel: "Sep", values: { active: 1840, signups: 420, target: 2200 } },
    { key: "d2", label: "Sep 15", values: { active: 2120, signups: 510, target: 2450 } },
    { key: "d3", label: "Oct 01", axisLabel: "Oct", values: { active: 2480, signups: 640, target: 2700 } },
    { key: "d4", label: "Oct 15", values: { active: 2890, signups: 780, target: 3000 } },
    { key: "d5", label: "Nov 01", axisLabel: "Nov", values: { active: 3410, signups: 960, target: 3350 } },
    { key: "d6", label: "Nov 15", values: { active: 4050, signups: 1220, target: 3600 } },
    { key: "d7", label: "Nov 27", axisLabel: "Now", values: { active: 4680, signups: 1490, target: 3800 } },
  ],
};

type QuarterKey = "q1" | "q2" | "q3";

const DONUT_DATASETS: Record<QuarterKey, DonutChartDatum[]> = {
  q1: [
    { key: "organic", label: "Organic search", value: 4280 },
    { key: "direct", label: "Direct", value: 2890 },
    { key: "referral", label: "Referral", value: 1940 },
    { key: "social", label: "Social", value: 1320 },
    { key: "email", label: "Newsletter", value: 870 },
  ],
  q2: [
    { key: "organic", label: "Organic search", value: 5120 },
    { key: "direct", label: "Direct", value: 3340 },
    { key: "referral", label: "Referral", value: 2680 },
    { key: "social", label: "Social", value: 1980 },
    { key: "email", label: "Newsletter", value: 1140 },
  ],
  q3: [
    { key: "organic", label: "Organic search", value: 5890 },
    { key: "direct", label: "Direct", value: 4110 },
    { key: "referral", label: "Referral", value: 3420 },
    { key: "social", label: "Social", value: 1650 },
    { key: "email", label: "Newsletter", value: 1780 },
  ],
};

const STREAM_SERIES: StreamgraphSeries[] = [
  { key: "api", label: "API & SDKs" },
  { key: "billing", label: "Billing" },
  { key: "onboarding", label: "Onboarding" },
  { key: "docs", label: "Documentation" },
];

type HalfYearKey = "h1" | "h2";

const STREAM_DATASETS: Record<HalfYearKey, StreamgraphDatum[]> = {
  h1: [
    { key: "m1", label: "Month 1", axisLabel: "Jan", values: { api: 120, billing: 64, onboarding: 95, docs: 52 } },
    { key: "m2", label: "Month 2", axisLabel: "Feb", values: { api: 145, billing: 72, onboarding: 88, docs: 68 } },
    { key: "m3", label: "Month 3", axisLabel: "Mar", values: { api: 180, billing: 61, onboarding: 110, docs: 82 } },
    { key: "m4", label: "Month 4", axisLabel: "Apr", values: { api: 165, billing: 84, onboarding: 130, docs: 74 } },
    { key: "m5", label: "Month 5", axisLabel: "May", values: { api: 210, billing: 91, onboarding: 105, docs: 95 } },
    { key: "m6", label: "Month 6", axisLabel: "Jun", values: { api: 240, billing: 78, onboarding: 122, docs: 108 } },
  ],
  h2: [
    { key: "m1", label: "Month 1", axisLabel: "Jul", values: { api: 225, billing: 92, onboarding: 118, docs: 104 } },
    { key: "m2", label: "Month 2", axisLabel: "Aug", values: { api: 260, billing: 108, onboarding: 142, docs: 96 } },
    { key: "m3", label: "Month 3", axisLabel: "Sep", values: { api: 310, billing: 95, onboarding: 165, docs: 124 } },
    { key: "m4", label: "Month 4", axisLabel: "Oct", values: { api: 290, billing: 116, onboarding: 148, docs: 138 } },
    { key: "m5", label: "Month 5", axisLabel: "Nov", values: { api: 345, billing: 102, onboarding: 172, docs: 152 } },
    { key: "m6", label: "Month 6", axisLabel: "Dec", values: { api: 380, billing: 124, onboarding: 158, docs: 164 } },
  ],
};

function buildBrushSeries(): {
  data: BrushChartDatum[];
  annotations: BrushChartAnnotation[];
  fullRange: [number, number];
  last60: [number, number];
  last30: [number, number];
} {
  const msPerDay = 86_400_000;
  const start = Date.UTC(2026, 7, 1);
  const count = 119;
  const data: BrushChartDatum[] = [];
  for (let i = 0; i < count; i += 1) {
    const date = start + i * msPerDay;
    const trend = 1800 + i * 24;
    const seasonal = Math.sin(i * 0.42) * 320 + Math.cos(i * 0.17) * 190;
    const launchBoost = i >= 45 ? 460 : 0;
    const apiBoost = i >= 88 ? 520 : 0;
    data.push({ date, value: Math.round(trend + seasonal + launchBoost + apiBoost) });
  }
  const end = start + (count - 1) * msPerDay;
  const annotations: BrushChartAnnotation[] = [
    { date: start + 45 * msPerDay, label: "v2.0 launch", description: "Public registry release" },
    { date: start + 88 * msPerDay, label: "API GA", description: "General availability for REST endpoints" },
  ];
  return {
    data,
    annotations,
    fullRange: [start, end],
    last60: [end - 60 * msPerDay, end],
    last30: [end - 30 * msPerDay, end],
  };
}

const BRUSH_BUNDLE = buildBrushSeries();

function generateDistribution(mean: number, spread: number, seed: number): number[] {
  const values: number[] = [];
  for (let i = 0; i < 42; i += 1) {
    const u1 = (((i * 19 + seed * 7) % 37) + 1) / 38;
    const u2 = (((i * 29 + seed * 11) % 41) + 1) / 42;
    const bell = (u1 + u2 - 1) * spread;
    const tail = Math.sin(i * 0.7 + seed) * (spread * 0.25);
    values.push(Math.round((mean + bell + tail) * 10) / 10);
  }
  return values;
}

type RidgelineDatasetKey = "latency" | "temp";

const RIDGELINE_DATASETS: Record<RidgelineDatasetKey, { label: string; unit: string; series: RidgelineSeries[] }> = {
  latency: {
    label: "API response latency by service",
    unit: " ms",
    series: [
      { id: "auth", label: "Auth", values: generateDistribution(36, 14, 1) },
      { id: "search", label: "Search", values: generateDistribution(62, 22, 2) },
      { id: "checkout", label: "Checkout", values: generateDistribution(84, 26, 3) },
      { id: "webhooks", label: "Webhooks", values: generateDistribution(112, 34, 4) },
      { id: "reports", label: "Reports", values: generateDistribution(148, 38, 5) },
    ],
  },
  temp: {
    label: "Monthly daytime highs in Zurich",
    unit: "°C",
    series: [
      { id: "auth", label: "Jan", values: generateDistribution(4, 6, 6) },
      { id: "search", label: "Mar", values: generateDistribution(11, 7, 7) },
      { id: "checkout", label: "May", values: generateDistribution(19, 8, 8) },
      { id: "webhooks", label: "Jul", values: generateDistribution(26, 7, 9) },
      { id: "reports", label: "Oct", values: generateDistribution(14, 6, 10) },
    ],
  },
};

type FiscalYearKey = "fy25" | "fy26";

const TREEMAP_DATASETS: Record<FiscalYearKey, TreemapNode> = {
  fy25: {
    id: "root",
    label: "Annual Revenue",
    children: [
      {
        id: "cloud",
        label: "Cloud Platform",
        children: [
          { id: "cloud-compute", label: "Compute", value: 420, color: 18 },
          { id: "cloud-storage", label: "Storage", value: 260, color: 14 },
          { id: "cloud-edge", label: "Edge CDN", value: 190, color: 29 },
        ],
      },
      {
        id: "dev",
        label: "Developer Tools",
        children: [
          { id: "dev-ci", label: "CI Runners", value: 240, color: 22 },
          { id: "dev-observability", label: "Observability", value: 185, color: 31 },
          { id: "dev-registry", label: "Registry", value: 120, color: 12 },
        ],
      },
      {
        id: "enterprise",
        label: "Enterprise Support",
        children: [
          { id: "ent-sla", label: "Dedicated SLA", value: 210, color: 9 },
          { id: "ent-security", label: "Compliance Pack", value: 145, color: 24 },
        ],
      },
    ],
  },
  fy26: {
    id: "root",
    label: "Annual Revenue",
    children: [
      {
        id: "cloud",
        label: "Cloud Platform",
        children: [
          { id: "cloud-compute", label: "Compute", value: 510, color: 24 },
          { id: "cloud-storage", label: "Storage", value: 295, color: 16 },
          { id: "cloud-edge", label: "Edge CDN", value: 280, color: 41 },
        ],
      },
      {
        id: "dev",
        label: "Developer Tools",
        children: [
          { id: "dev-ci", label: "CI Runners", value: 315, color: 32 },
          { id: "dev-observability", label: "Observability", value: 270, color: 44 },
          { id: "dev-registry", label: "Registry", value: 155, color: 27 },
        ],
      },
      {
        id: "enterprise",
        label: "Enterprise Support",
        children: [
          { id: "ent-sla", label: "Dedicated SLA", value: 240, color: 14 },
          { id: "ent-security", label: "Compliance Pack", value: 220, color: 38 },
        ],
      },
    ],
  },
};

type WaffleYearKey = "2024" | "2025" | "2026";

const WAFFLE_DATASETS: Record<WaffleYearKey, WaffleCategory[]> = {
  "2024": [
    { key: "solar", label: "Solar & Wind", value: 34 },
    { key: "hydro", label: "Hydro", value: 22 },
    { key: "nuclear", label: "Nuclear", value: 19 },
    { key: "gas", label: "Natural Gas", value: 25 },
  ],
  "2025": [
    { key: "solar", label: "Solar & Wind", value: 44 },
    { key: "hydro", label: "Hydro", value: 21 },
    { key: "nuclear", label: "Nuclear", value: 18 },
    { key: "gas", label: "Natural Gas", value: 17 },
  ],
  "2026": [
    { key: "solar", label: "Solar & Wind", value: 56 },
    { key: "hydro", label: "Hydro", value: 20 },
    { key: "nuclear", label: "Nuclear", value: 15 },
    { key: "gas", label: "Natural Gas", value: 9 },
  ],
};

type SlopeDatasetKey = "conversion" | "nps";

const SLOPE_DATASETS: Record<
  SlopeDatasetKey,
  { label: string; startLabel: string; endLabel: string; suffix: string; highlight: string; data: SlopeItem[] }
> = {
  conversion: {
    label: "Signup conversion rate by channel",
    startLabel: "Q1",
    endLabel: "Q4",
    suffix: "%",
    highlight: "organic",
    data: [
      { key: "organic", label: "Organic search", start: 4.2, end: 6.8 },
      { key: "docs", label: "Docs & examples", start: 5.1, end: 6.1 },
      { key: "referral", label: "Partner referrals", start: 3.8, end: 5.4 },
      { key: "newsletter", label: "Newsletter", start: 4.6, end: 4.1 },
      { key: "paid", label: "Paid social", start: 2.9, end: 3.2 },
    ],
  },
  nps: {
    label: "Customer satisfaction by segment",
    startLabel: "2025",
    endLabel: "2026",
    suffix: " pts",
    highlight: "docs",
    data: [
      { key: "organic", label: "Indie makers", start: 54, end: 68 },
      { key: "docs", label: "Design engineers", start: 61, end: 79 },
      { key: "referral", label: "Agencies", start: 48, end: 59 },
      { key: "newsletter", label: "Startups", start: 52, end: 64 },
      { key: "paid", label: "Enterprise", start: 41, end: 55 },
    ],
  },
};

export function ChartsDemos() {
  // Gauge state
  const [gaugePreset, setGaugePreset] = useState<GaugePresetKey>("steady");
  const activeGauge = GAUGE_PRESETS[gaugePreset];

  // AnimatedCounter state
  const [counterWindow, setCounterWindow] = useState<CounterWindow>("monthly");
  const [counterBump, setCounterBump] = useState(0);
  const activeCounters = COUNTER_PRESETS[counterWindow];

  // BarChart state
  const [barRange, setBarRange] = useState<BarRangeKey>("this-week");
  const activeBar = BAR_DATASETS[barRange];

  // ActivityHeatmap state
  const [heatmapSpan, setHeatmapSpan] = useState<"year" | "half">("year");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // LineChart state
  const [lineRange, setLineRange] = useState<LineRangeKey>("30d");
  const [lineCurve, setLineCurve] = useState<"smooth" | "linear">("smooth");
  const [hoveredLineLabel, setHoveredLineLabel] = useState<string | null>(null);

  // DonutChart state
  const [donutQuarter, setDonutQuarter] = useState<QuarterKey>("q2");

  // Streamgraph state
  const [streamHalf, setStreamHalf] = useState<HalfYearKey>("h1");
  const [streamOffset, setStreamOffset] = useState<"wiggle" | "silhouette" | "zero">("wiggle");

  // BrushChart state
  const [brushRange, setBrushRange] = useState<[number, number]>(BRUSH_BUNDLE.last60);

  // Ridgeline state
  const [ridgeKey, setRidgeKey] = useState<RidgelineDatasetKey>("latency");
  const activeRidge = RIDGELINE_DATASETS[ridgeKey];

  // Treemap state
  const [treemapYear, setTreemapYear] = useState<FiscalYearKey>("fy26");

  // WaffleChart state
  const [waffleYear, setWaffleYear] = useState<WaffleYearKey>("2025");

  // SlopeChart state
  const [slopeKey, setSlopeKey] = useState<SlopeDatasetKey>("conversion");
  const activeSlope = SLOPE_DATASETS[slopeKey];

  const heatmapDays = useMemo(() => (heatmapSpan === "year" ? HEATMAP_YEAR : HEATMAP_HALF), [heatmapSpan]);

  return (
    <div className={tw("flex flex-col gap-6")}>
      <DemoStage
        id="sparkline"
        title="Sparkline"
        description="Compact inline trend curves with pointer and keyboard point scrubbing."
      >
        <div className={tw("grid gap-4 sm:grid-cols-2 lg:grid-cols-4")}>
          <div className={tw("rounded-lg border border-border bg-card p-4")}>
            <Sparkline
              label="Daily visits"
              data={[120, 142, 138, 165, 192, 184, 210, 224, 218, 245, 260, 282]}
              labels={SPARKLINE_LABELS}
              value="282K"
              change="+18.4%"
              tone="accent"
              formatValue={(val) => `${val}K`}
            />
          </div>
          <div className={tw("rounded-lg border border-border bg-card p-4")}>
            <Sparkline
              label="Uptime"
              data={[99.8, 99.9, 99.95, 99.92, 99.98, 99.99, 99.97, 99.99, 100, 99.98, 99.99, 100]}
              labels={SPARKLINE_LABELS}
              value="99.99%"
              change="+0.04%"
              tone="success"
              formatValue={(val) => `${val.toFixed(2)}%`}
            />
          </div>
          <div className={tw("rounded-lg border border-border bg-card p-4")}>
            <Sparkline
              label="Queue wait"
              data={[18, 22, 20, 26, 31, 29, 34, 38, 35, 42, 39, 44]}
              labels={SPARKLINE_LABELS}
              value="44 ms"
              change="+9 ms"
              tone="warning"
              formatValue={(val) => `${val} ms`}
            />
          </div>
          <div className={tw("rounded-lg border border-border bg-card p-4")}>
            <Sparkline
              label="Error rate"
              data={[0.8, 0.7, 0.9, 1.2, 1.1, 1.4, 1.3, 1.6, 1.9, 1.7, 2.1, 2.3]}
              labels={SPARKLINE_LABELS}
              value="2.3%"
              change="+0.6%"
              tone="danger"
              formatValue={(val) => `${val.toFixed(1)}%`}
            />
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="gauge"
        title="Gauge"
        description="Semi-circular meter that springs cleanly across configurable threshold bands."
        controls={
          <SegmentedControl
            label="Cluster load preset"
            value={gaugePreset}
            onValueChange={(next) => {
              if (next === "idle" || next === "steady" || next === "busy" || next === "critical") {
                setGaugePreset(next);
              }
            }}
            options={[
              { value: "idle", label: "28%" },
              { value: "steady", label: "62%" },
              { value: "busy", label: "84%" },
              { value: "critical", label: "96%" },
            ]}
          />
        }
      >
        <div className={tw("flex justify-center py-2")}>
          <Gauge
            value={activeGauge.value}
            label="Compute utilization"
            detail={activeGauge.detail}
            thresholds={GAUGE_THRESHOLDS}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="animated-counter"
        title="Animated counter"
        description="Rolling numeric readout for live KPI updates."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Counter timeframe"
              value={counterWindow}
              onValueChange={(next) => {
                if (next === "monthly" || next === "quarterly" || next === "annual") setCounterWindow(next);
              }}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "quarterly", label: "Quarterly" },
                { value: "annual", label: "Annual" },
              ]}
            />
            <Button variant="secondary" size="sm" onClick={() => setCounterBump((prev) => prev + 1)}>
              +5% bump
            </Button>
          </div>
        }
      >
        <div className={tw("grid gap-4 sm:grid-cols-3")}>
          <div className={tw("rounded-lg border border-border bg-card p-5")}>
            <AnimatedCounter
              label="Recurring revenue"
              prefix="$"
              value={Math.round(activeCounters.revenue * (1 + counterBump * 0.05))}
            />
          </div>
          <div className={tw("rounded-lg border border-border bg-card p-5")}>
            <AnimatedCounter
              label="Net retention"
              suffix="%"
              decimals={1}
              value={Math.min(100, Number((activeCounters.retention + counterBump * 0.2).toFixed(1)))}
            />
          </div>
          <div className={tw("rounded-lg border border-border bg-card p-5")}>
            <AnimatedCounter
              label="Deployments"
              value={Math.round(activeCounters.deployments * (1 + counterBump * 0.05))}
            />
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="bar-chart"
        title="Bar chart"
        description="Scrubbable column chart with stable bar keys and springing average reference line."
        controls={
          <SegmentedControl
            label="Week range"
            value={barRange}
            onValueChange={(next) => {
              if (next === "this-week" || next === "last-week") setBarRange(next);
            }}
            options={[
              { value: "this-week", label: "This week" },
              { value: "last-week", label: "Last week" },
            ]}
          />
        }
      >
        <BarChart
          data={activeBar.data}
          label="Focus minutes"
          period={activeBar.period}
          unit="min"
          showAverage
          height={210}
        />
      </DemoStage>

      <DemoStage
        id="activity-heatmap"
        title="Activity heatmap"
        description="Daily contribution grid with keyboard navigation, hover inspection, and date selection."
      >
        <div className={tw("flex flex-col gap-3")}>
          <ActivityHeatmap
            days={heatmapDays}
            label="Repository commits"
            period={heatmapSpan === "year" ? "the past year" : "the past 6 months"}
            unit={{ one: "commit", other: "commits" }}
            selectedDate={selectedDay}
            onSelectDate={(date) => setSelectedDay((prev) => (prev === date ? null : date))}
            actions={
              <SegmentedControl
                label="Heatmap span"
                value={heatmapSpan}
                onValueChange={(next) => {
                  if (next === "year" || next === "half") setHeatmapSpan(next);
                }}
                options={[
                  { value: "half", label: "6M" },
                  { value: "year", label: "1Y" },
                ]}
              />
            }
          />
          {selectedDay ? (
            <p className={tw("text-xs text-muted-foreground")}>
              Selected day: <span className={tw("font-mono text-foreground")}>{selectedDay}</span>
            </p>
          ) : null}
        </div>
      </DemoStage>

      <DemoStage
        id="line-chart"
        title="Line chart"
        description="Multi-series morphing line chart with gliding crosshair and legend visibility toggles."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Line chart window"
              value={lineRange}
              onValueChange={(next) => {
                if (next === "14d" || next === "30d" || next === "90d") setLineRange(next);
              }}
              options={[
                { value: "14d", label: "14D" },
                { value: "30d", label: "30D" },
                { value: "90d", label: "90D" },
              ]}
            />
            <SegmentedControl
              label="Line curve"
              value={lineCurve}
              onValueChange={(next) => {
                if (next === "smooth" || next === "linear") setLineCurve(next);
              }}
              options={[
                { value: "smooth", label: "Smooth" },
                { value: "linear", label: "Linear" },
              ]}
            />
          </div>
        }
      >
        <div className={tw("flex flex-col gap-2")}>
          <div className={tw("flex items-center justify-between text-xs text-muted-foreground")}>
            <span>Scrub across the plot or toggle legend items to isolate a series.</span>
            {hoveredLineLabel ? (
              <Badge tone="info" size="sm">
                {hoveredLineLabel}
              </Badge>
            ) : null}
          </div>
          <LineChart
            data={LINE_DATASETS[lineRange]}
            series={LINE_SERIES}
            label="Growth metrics"
            curve={lineCurve}
            height={230}
            legend
            onActiveChange={(_index, datum) => {
              setHoveredLineLabel(datum ? `${datum.label}: ${datum.values.active ?? 0} active` : null);
            }}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="donut-chart"
        title="Donut chart"
        description="Morphing arc segments with rolling center readout and interactive legend filtering."
        controls={
          <SegmentedControl
            label="Traffic quarter"
            value={donutQuarter}
            onValueChange={(next) => {
              if (next === "q1" || next === "q2" || next === "q3") setDonutQuarter(next);
            }}
            options={[
              { value: "q1", label: "Q1" },
              { value: "q2", label: "Q2" },
              { value: "q3", label: "Q3" },
            ]}
          />
        }
      >
        <DonutChart
          data={DONUT_DATASETS[donutQuarter]}
          label="Visits by acquisition channel"
          unit="visits"
          totalLabel="Total visits"
          legend
          legendAction="toggle"
        />
      </DemoStage>

      <DemoStage
        id="streamgraph"
        title="Streamgraph"
        description="Layered streams that morph cleanly between halves and baseline offsets."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Stream period"
              value={streamHalf}
              onValueChange={(next) => {
                if (next === "h1" || next === "h2") setStreamHalf(next);
              }}
              options={[
                { value: "h1", label: "H1" },
                { value: "h2", label: "H2" },
              ]}
            />
            <SegmentedControl
              label="Baseline offset"
              value={streamOffset}
              onValueChange={(next) => {
                if (next === "wiggle" || next === "silhouette" || next === "zero") setStreamOffset(next);
              }}
              options={[
                { value: "wiggle", label: "Wiggle" },
                { value: "silhouette", label: "Center" },
                { value: "zero", label: "Stacked" },
              ]}
            />
          </div>
        }
      >
        <Streamgraph
          data={STREAM_DATASETS[streamHalf]}
          series={STREAM_SERIES}
          label="Support volume by topic"
          unit="tickets"
          offset={streamOffset}
          directLabels
          legend
          height={250}
        />
      </DemoStage>

      <DemoStage
        id="brush-chart"
        title="Brush chart"
        description="Dense time series paired with a draggable overview strip and event annotations."
        controls={
          <div className={tw("flex flex-wrap items-center gap-1.5")}>
            <Button variant="secondary" size="sm" onClick={() => setBrushRange(BRUSH_BUNDLE.fullRange)}>
              All 120d
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setBrushRange(BRUSH_BUNDLE.last60)}>
              Last 60d
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setBrushRange(BRUSH_BUNDLE.last30)}>
              Last 30d
            </Button>
          </div>
        }
      >
        <BrushChart
          data={BRUSH_BUNDLE.data}
          annotations={BRUSH_BUNDLE.annotations}
          label="Daily active users"
          unit="users"
          range={brushRange}
          onRangeChange={setBrushRange}
          height={210}
        />
      </DemoStage>

      <DemoStage
        id="ridgeline"
        title="Ridgeline"
        description="Overlapping kernel density curves that lift and highlight on hover or focus."
        controls={
          <SegmentedControl
            label="Ridgeline dataset"
            value={ridgeKey}
            onValueChange={(next) => {
              if (next === "latency" || next === "temp") setRidgeKey(next);
            }}
            options={[
              { value: "latency", label: "API latency" },
              { value: "temp", label: "Temperatures" },
            ]}
          />
        }
      >
        <Ridgeline series={activeRidge.series} label={activeRidge.label} unit={activeRidge.unit} tint />
      </DemoStage>

      <DemoStage
        id="treemap"
        title="Treemap"
        description="Squarified hierarchical tiles with click-to-drill-down zoom and growth shading."
        controls={
          <SegmentedControl
            label="Fiscal year"
            value={treemapYear}
            onValueChange={(next) => {
              if (next === "fy25" || next === "fy26") setTreemapYear(next);
            }}
            options={[
              { value: "fy25", label: "FY 2025" },
              { value: "fy26", label: "FY 2026" },
            ]}
          />
        }
      >
        <Treemap
          data={TREEMAP_DATASETS[treemapYear]}
          label="Revenue breakdown"
          formatValue={(value) => `$${value}K`}
          colorLabel="YoY growth"
          formatColor={(value) => `+${Math.round(value)}%`}
          height={300}
        />
      </DemoStage>

      <DemoStage
        id="waffle-chart"
        title="Waffle chart"
        description="10×10 unit grid where cells flow smoothly across categories when datasets change."
        controls={
          <SegmentedControl
            label="Energy mix year"
            value={waffleYear}
            onValueChange={(next) => {
              if (next === "2024" || next === "2025" || next === "2026") setWaffleYear(next);
            }}
            options={[
              { value: "2024", label: "2024" },
              { value: "2025", label: "2025" },
              { value: "2026", label: "2026 Target" },
            ]}
          />
        }
      >
        <WaffleChart
          data={WAFFLE_DATASETS[waffleYear]}
          label="Electricity generation share"
          unit="%"
          accentKey="solar"
          legend
        />
      </DemoStage>

      <DemoStage
        id="slope-chart"
        title="Slope chart"
        description="Two-axis comparison visualizing rank shifts and deltas across periods."
        controls={
          <SegmentedControl
            label="Slope dataset"
            value={slopeKey}
            onValueChange={(next) => {
              if (next === "conversion" || next === "nps") setSlopeKey(next);
            }}
            options={[
              { value: "conversion", label: "Conversion" },
              { value: "nps", label: "NPS score" },
            ]}
          />
        }
      >
        <SlopeChart
          data={activeSlope.data}
          label={activeSlope.label}
          startLabel={activeSlope.startLabel}
          endLabel={activeSlope.endLabel}
          highlightKey={activeSlope.highlight}
          formatValue={(value) => `${value}${activeSlope.suffix}`}
          ranks
        />
      </DemoStage>
    </div>
  );
}
