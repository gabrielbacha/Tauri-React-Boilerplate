// Sample data for the Northstar demo: the figures, names and dates shown on https://uiarc.dev/demo, where a page
// shows them. Series the demo draws without listing (sparklines, uptime bars, churn) are generated here.

export type Tone = "teal" | "sky" | "orchid" | "violet" | "rose" | "amber" | "green";
export type MarkShape = "quarter" | "bars" | "grid" | "diamond" | "triangle" | "ring";

export interface Company {
  name: string;
  domain: string;
  tone: Tone;
  shape: MarkShape;
}

export const COMPANIES = {
  meridian: { name: "Meridian Air", domain: "meridianair.com", tone: "sky", shape: "quarter" },
  halcyon: { name: "Halcyon Freight", domain: "halcyonfreight.com", tone: "violet", shape: "bars" },
  tidewater: { name: "Tidewater Energy", domain: "tidewater.energy", tone: "teal", shape: "ring" },
  brightline: { name: "Brightline Health", domain: "brightline.health", tone: "green", shape: "diamond" },
  atlas: { name: "Atlas Robotics", domain: "atlasrobotics.ai", tone: "orchid", shape: "triangle" },
  copperleaf: { name: "Copperleaf Insurance", domain: "copperleaf.co", tone: "amber", shape: "quarter" },
  lumen: { name: "Lumen Retail", domain: "lumenretail.com", tone: "rose", shape: "grid" },
  orbital: { name: "Orbital Payroll", domain: "orbitalpayroll.com", tone: "amber", shape: "quarter" },
  vantage: { name: "Vantage Mobility", domain: "vantage.mobi", tone: "sky", shape: "diamond" },
  juniper: { name: "Juniper Labs", domain: "juniperlabs.io", tone: "green", shape: "grid" },
  pinecrest: { name: "Pinecrest Schools", domain: "pinecrest.edu", tone: "teal", shape: "bars" },
  kestrel: { name: "Kestrel Coffee", domain: "kestrel.coffee", tone: "rose", shape: "ring" },
} satisfies Record<string, Company>;
export type CompanyId = keyof typeof COMPANIES;

export const ACCOUNT = {
  name: "Emma Collins",
  email: "emma@northstar.studio",
  billingEmail: "billing@northstar.studio",
  workspace: "Northstar",
};
export const SEATS = { used: 12, total: 15 };

// A small deterministic generator, so generated series look the same on every run.
function series(seed: number, length: number, start: number, drift: number, noise: number): number[] {
  let state = seed;
  const random = (): number => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const values: number[] = [];
  let value = start;
  for (let index = 0; index < length; index += 1) {
    value += drift + (random() - 0.5) * noise;
    values.push(Math.max(0, Math.round(value * 10) / 10));
  }
  return values;
}

// Overview

export const REVENUE_MONTHS = [
  ["Dec 2025", "Dec", 167700, 130806],
  ["Jan 2026", "Jan", 173800, 135564],
  ["Feb 2026", "Feb", 176900, 137982],
  ["Mar 2026", "Mar", 184800, 144144],
  ["Apr 2026", "Apr", 192200, 149916],
  ["May 2026", "May", 195200, 152256],
  ["Jun 2026", "Jun", 206300, 160914],
  ["Jul 2026", "Jul", 211900, 165282],
  ["Aug 2026", "Aug", 216100, 168558],
  ["Sep 2026", "Sep", 224900, 175422],
  ["Oct 2026", "Oct", 232000, 180960],
  ["Nov 2026", "Nov", 241800, 188604],
] as const;

export type OverviewRange = "3M" | "6M" | "12M";
export interface StatData {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta: string;
  trend: "up" | "down";
  /** Whether the trend is good news, which picks green or red. */
  good: boolean;
}

export const OVERVIEW_STATS: Record<OverviewRange, StatData[]> = {
  "12M": [
    { label: "Recurring revenue", value: 241800, prefix: "$", delta: "44.6% this year", trend: "up", good: true },
    { label: "Paying customers", value: 214, delta: "71 new", trend: "up", good: true },
    { label: "Net retention", value: 108, suffix: "%", delta: "6 pts", trend: "up", good: true },
    { label: "Logo churn", value: 1.9, suffix: "%", decimals: 1, delta: "0.5 pts", trend: "down", good: true },
  ],
  "6M": [
    { label: "Recurring revenue", value: 241800, prefix: "$", delta: "23.9% in 6 months", trend: "up", good: true },
    { label: "Paying customers", value: 214, delta: "38 new", trend: "up", good: true },
    { label: "Net retention", value: 107, suffix: "%", delta: "3 pts", trend: "up", good: true },
    { label: "Logo churn", value: 2.1, suffix: "%", decimals: 1, delta: "0.2 pts", trend: "down", good: true },
  ],
  "3M": [
    { label: "Recurring revenue", value: 241800, prefix: "$", delta: "11.9% in 3 months", trend: "up", good: true },
    { label: "Paying customers", value: 214, delta: "19 new", trend: "up", good: true },
    { label: "Net retention", value: 106, suffix: "%", delta: "1 pt", trend: "up", good: true },
    { label: "Logo churn", value: 2.3, suffix: "%", decimals: 1, delta: "0.4 pts", trend: "up", good: false },
  ],
};

export const NEEDS_ATTENTION: { company: CompanyId; detail: string; action: string; to: string }[] = [
  { company: "orbital", detail: "Card declined twice", action: "Retry", to: "billing" },
  { company: "pinecrest", detail: "Seat use down to 46%", action: "Review", to: "customers" },
  { company: "juniper", detail: "Trial ends in 6 days", action: "Open", to: "customers" },
  { company: "vantage", detail: "Trial ends in 13 days", action: "Open", to: "customers" },
];

export const RECENT_ACTIVITY: { actor?: string; text: string; time: string }[] = [
  { actor: "Tyler", text: "moved Halcyon Freight to Enterprise", time: "12m ago" },
  { actor: "Nathan", text: "sent SAML single sign-on to review", time: "39m ago" },
  { text: "Orbital Payroll's card was declined", time: "2h ago" },
  { actor: "Olivia", text: "rotated the production API key", time: "3h ago" },
  { actor: "Hannah", text: "logged a call with Copperleaf Insurance", time: "5h ago" },
];

// Projects

export type ProjectStatus = "Shipped" | "In review" | "In progress" | "Planned";
export interface Project {
  name: string;
  description: string;
  status: ProjectStatus;
  priority: "Urgent" | "High" | "Medium" | "Low";
  progress: number;
  due: string;
  team: string[];
  tone: Tone;
}

export const PROJECTS: Project[] = [
  {
    name: "Mobile clock-in",
    description: "Geofenced clock-in for field crews on iOS and Android.",
    status: "Shipped",
    priority: "High",
    progress: 100,
    due: "Nov 6",
    team: ["Marcus Johnson", "Olivia Bennett", "Daniel Kim"],
    tone: "green",
  },
  {
    name: "SAML single sign-on",
    description: "Okta and Entra ID sign-in for Scale and Enterprise workspaces.",
    status: "In review",
    priority: "Urgent",
    progress: 88,
    due: "Nov 27",
    team: ["Nathan Cole", "Olivia Bennett"],
    tone: "amber",
  },
  {
    name: "Rota assistant",
    description: "Draft next week's rota from availability and labour rules.",
    status: "In review",
    priority: "High",
    progress: 81,
    due: "Dec 2",
    team: ["Jasmine Brooks", "Daniel Kim", "Marcus Johnson"],
    tone: "orchid",
  },
  {
    name: "Shift swap marketplace",
    description: "Let staff trade shifts with manager approval in one tap.",
    status: "In progress",
    priority: "High",
    progress: 64,
    due: "Dec 11",
    team: ["Marcus Johnson", "Jasmine Brooks"],
    tone: "violet",
  },
  {
    name: "Payroll export",
    description: "Send approved hours to Gusto, Deel and ADP every pay period.",
    status: "In progress",
    priority: "High",
    progress: 52,
    due: "Dec 18",
    team: ["Daniel Kim", "Sofia Ramirez"],
    tone: "sky",
  },
  {
    name: "Demand forecasting",
    description: "Suggest staffing levels from last year's footfall and bookings.",
    status: "In progress",
    priority: "Medium",
    progress: 37,
    due: "Jan 22",
    team: ["Chloe Nguyen", "Daniel Kim"],
    tone: "amber",
  },
  {
    name: "Audit log export",
    description: "Stream workspace events to Splunk and Datadog.",
    status: "Planned",
    priority: "Low",
    progress: 0,
    due: "Jan 30",
    team: [],
    tone: "teal",
  },
  {
    name: "Guided onboarding",
    description: "A first-week checklist that imports staff and builds the first rota.",
    status: "Planned",
    priority: "Medium",
    progress: 8,
    due: "Feb 12",
    team: ["Jasmine Brooks"],
    tone: "rose",
  },
];

export const PINNED: CompanyId[] = ["meridian", "halcyon", "orbital"];

// Customers

export type Health = "Healthy" | "Watch" | "At risk";
export type Plan = "Enterprise" | "Scale" | "Growth" | "Starter";
export interface Customer {
  company: CompanyId;
  plan: Plan;
  flag?: "Past due" | "Trial";
  mrr: number;
  seats: number;
  seatLimit: number;
  health: Health;
  owner: string;
  trend: number[];
}

const customer = (
  company: CompanyId,
  plan: Plan,
  mrr: number,
  seats: number,
  seatLimit: number,
  health: Health,
  owner: string,
  seed: number,
  flag?: Customer["flag"],
): Customer => ({
  company,
  plan,
  mrr,
  seats,
  seatLimit,
  health,
  owner,
  flag,
  trend: series(seed, 12, 10, health === "At risk" ? -0.4 : health === "Watch" ? 0 : 0.5, 2.4),
});

export const CUSTOMERS: Customer[] = [
  customer("meridian", "Enterprise", 21200, 488, 520, "Healthy", "Tyler Hayes", 11),
  customer("halcyon", "Enterprise", 18400, 372, 400, "Healthy", "Tyler Hayes", 23),
  customer("tidewater", "Enterprise", 15800, 301, 320, "Healthy", "Tyler Hayes", 37),
  customer("brightline", "Scale", 9600, 171, 180, "Healthy", "Hannah Walsh", 41),
  customer("atlas", "Scale", 8400, 112, 160, "Watch", "Hannah Walsh", 53),
  customer("copperleaf", "Scale", 7200, 98, 150, "Watch", "Ryan Sullivan", 67),
  customer("lumen", "Scale", 6900, 133, 140, "Healthy", "Hannah Walsh", 71),
  customer("orbital", "Growth", 3400, 41, 60, "At risk", "Hannah Walsh", 83, "Past due"),
  customer("vantage", "Growth", 3100, 52, 55, "Healthy", "Tyler Hayes", 97, "Trial"),
  customer("juniper", "Growth", 2800, 44, 50, "Healthy", "Tyler Hayes", 101, "Trial"),
  customer("pinecrest", "Growth", 2100, 37, 80, "At risk", "Ryan Sullivan", 113),
  customer("kestrel", "Starter", 480, 12, 12, "Healthy", "Ryan Sullivan", 127),
];

// Team

export type Role = "Owner" | "Admin" | "Member" | "Viewer";
export type Department = "Growth" | "Product" | "Engineering" | "Success" | "Sales";
export interface Person {
  name: string;
  email: string;
  title: string;
  team: Department;
  role: Role;
  lastActive: string;
  invited?: boolean;
}

const person = (name: string, title: string, team: Department, role: Role, lastActive: string, invited = false) => ({
  name,
  email: `${name.split(" ")[0].toLowerCase()}@northstar.studio`,
  title,
  team,
  role,
  lastActive,
  invited,
});

export const PEOPLE: Person[] = [
  person("Emma Collins", "Head of growth", "Growth", "Owner", "Now"),
  person("Nathan Cole", "Engineering manager", "Engineering", "Admin", "18m ago"),
  person("Jasmine Brooks", "Design lead", "Product", "Admin", "Now"),
  person("Sofia Ramirez", "Operations lead", "Success", "Admin", "6h ago"),
  person("Marcus Johnson", "Frontend engineer", "Engineering", "Member", "2h ago"),
  person("Olivia Bennett", "Platform engineer", "Engineering", "Member", "4h ago"),
  person("Daniel Kim", "Backend engineer", "Engineering", "Member", "22h ago"),
  person("Hannah Walsh", "Customer success", "Success", "Member", "1h ago"),
  person("Ryan Sullivan", "Account executive", "Sales", "Member", "Yesterday"),
  person("Tyler Hayes", "Sales lead", "Sales", "Member", "3h ago"),
  person("Ava Mitchell", "Marketing manager", "Growth", "Member", "Invited", true),
  person("Chloe Nguyen", "Data analyst", "Growth", "Viewer", "Nov 21"),
];

export const ROLES: Role[] = ["Owner", "Admin", "Member", "Viewer"];
/** Each permission and the roles that hold it. */
export const PERMISSIONS: [string, Role[]][] = [
  ["View customers and reports", ["Owner", "Admin", "Member", "Viewer"]],
  ["Edit customers and projects", ["Owner", "Admin", "Member"]],
  ["Invite and manage people", ["Owner", "Admin"]],
  ["Manage API keys and webhooks", ["Owner", "Admin"]],
  ["Billing and workspace deletion", ["Owner"]],
];

// Activity

export type ActivityCategory = "Customers" | "Billing" | "Team" | "Security" | "Developers" | "Projects";
export interface ActivityEvent {
  /** Set on events the Live switch adds, which can repeat a text. */
  id?: string;
  actor?: string;
  text: string;
  detail?: string;
  subject?: string;
  subjectTone?: Tone;
  time: string;
  category: ActivityCategory;
}

export const ACTIVITY_DAYS: { day: string; events: ActivityEvent[] }[] = [
  {
    day: "Today",
    events: [
      {
        actor: "Tyler Hayes",
        text: "moved Halcyon Freight to Enterprise",
        detail: "+$4,200 MRR from 120 extra seats",
        subject: "Halcyon Freight",
        subjectTone: "violet",
        time: "12m ago",
        category: "Customers",
      },
      {
        actor: "Nathan Cole",
        text: "sent SAML single sign-on to review",
        subject: "SAML single sign-on",
        subjectTone: "amber",
        time: "39m ago",
        category: "Projects",
      },
      {
        text: "Orbital Payroll's card was declined",
        detail: "Second attempt. Next retry Nov 26",
        subject: "Orbital Payroll",
        subjectTone: "amber",
        time: "2h ago",
        category: "Billing",
      },
      {
        actor: "Olivia Bennett",
        text: "rotated the production API key",
        detail: "Key ending 9f2c. The old key stops working in 24 hours",
        time: "3h ago",
        category: "Developers",
      },
      {
        actor: "Hannah Walsh",
        text: "logged a call with Copperleaf Insurance",
        detail: "Claims team is moving to a new rota pattern in December",
        subject: "Copperleaf Insurance",
        subjectTone: "amber",
        time: "5h ago",
        category: "Customers",
      },
      {
        actor: "Emma Collins",
        text: "invited Ava Mitchell as a member",
        detail: "Invite expires in 7 days",
        time: "6h ago",
        category: "Team",
      },
    ],
  },
  {
    day: "Yesterday",
    events: [
      { actor: "Sofia Ramirez", text: "required two-factor sign-in for admins", time: "5:40 PM", category: "Security" },
      {
        actor: "Tyler Hayes",
        text: "started a trial for Vantage Mobility",
        detail: "14 days, 55 seats",
        subject: "Vantage Mobility",
        subjectTone: "sky",
        time: "4:02 PM",
        category: "Customers",
      },
      {
        actor: "Marcus Johnson",
        text: "shipped offline mode for mobile clock-in",
        subject: "Mobile clock-in",
        subjectTone: "green",
        time: "12:30 PM",
        category: "Projects",
      },
      {
        text: "Tidewater Energy paid invoice NS-2026-1184",
        detail: "$47,400 for the quarter",
        subject: "Tidewater Energy",
        subjectTone: "teal",
        time: "9:15 AM",
        category: "Billing",
      },
    ],
  },
  {
    day: "Sunday, Nov 22",
    events: [
      {
        actor: "Daniel Kim",
        text: "added a webhook for payroll.approved",
        detail: "https://hooks.orbitalpayroll.com/northstar",
        time: "3:50 PM",
        category: "Developers",
      },
      {
        actor: "Ryan Sullivan",
        text: "flagged Pinecrest Schools as at risk",
        detail: "Champion left in October",
        subject: "Pinecrest Schools",
        subjectTone: "teal",
        time: "11:08 AM",
        category: "Customers",
      },
    ],
  },
  {
    day: "Saturday, Nov 21",
    events: [
      {
        actor: "Jasmine Brooks",
        text: "shared the rota assistant prototype",
        subject: "Rota assistant",
        subjectTone: "orchid",
        time: "2:26 PM",
        category: "Projects",
      },
      { actor: "Nathan Cole", text: "changed Chloe Nguyen's role to viewer", time: "10:41 AM", category: "Team" },
    ],
  },
  {
    day: "Friday, Nov 20",
    events: [
      {
        text: "Blocked a sign-in from an unrecognized device",
        detail: "Lisbon, Portugal. Account: ryan@northstar.studio",
        time: "4:18 PM",
        category: "Security",
      },
    ],
  },
  {
    day: "Thursday, Nov 19",
    events: [
      {
        actor: "Hannah Walsh",
        text: "renewed Lumen Retail for a year",
        detail: "$82,800 a year",
        subject: "Lumen Retail",
        subjectTone: "rose",
        time: "1:00 PM",
        category: "Customers",
      },
    ],
  },
];

/** Events the Live switch adds to the top of the feed, one at a time. */
export const LIVE_EVENTS: Omit<ActivityEvent, "time">[] = [
  { actor: "Hannah Walsh", text: "added 8 seats to Brightline Health", detail: "+$420 MRR", category: "Customers" },
  { actor: "Marcus Johnson", text: "merged the shift swap approval flow", category: "Projects" },
  { text: "Kestrel Coffee paid invoice NS-2026-1203", detail: "$480 for the month", category: "Billing" },
  { actor: "Sofia Ramirez", text: "reset two-factor sign-in for Daniel Kim", category: "Security" },
  { actor: "Tyler Hayes", text: "booked a renewal call with Meridian Air", category: "Customers" },
];

// Status

export const SERVICES: { name: string; uptime: string; incidents: number[] }[] = [
  { name: "API", uptime: "99.98", incidents: [61, 80] },
  { name: "Dashboard", uptime: "100.00", incidents: [49] },
  { name: "Webhooks", uptime: "99.98", incidents: [18, 77] },
  { name: "Mobile sync", uptime: "99.97", incidents: [37, 87] },
  { name: "Payroll exports", uptime: "99.99", incidents: [36, 86] },
  { name: "Sign in", uptime: "100.00", incidents: [53] },
];
/** Days with an outage rather than a degradation, drawn in red. */
export const OUTAGE_DAYS: Record<string, number[]> = { API: [61] };

export const LATENCY: [string, string, number, number][] = [
  ["Wed, Nov 11", "Nov 11", 103, 241],
  ["Thu, Nov 12", "Nov 12", 103, 235],
  ["Fri, Nov 13", "Nov 13", 95, 235],
  ["Sat, Nov 14", "Nov 14", 102, 269],
  ["Sun, Nov 15", "Nov 15", 94, 261],
  ["Mon, Nov 16", "Nov 16", 95, 230],
  ["Tue, Nov 17", "Nov 17", 98, 261],
  ["Wed, Nov 18", "Nov 18", 98, 230],
  ["Thu, Nov 19", "Nov 19", 100, 242],
  ["Fri, Nov 20", "Nov 20", 92, 274],
  ["Sat, Nov 21", "Nov 21", 165, 417],
  ["Sun, Nov 22", "Nov 22", 104, 242],
  ["Mon, Nov 23", "Nov 23", 103, 266],
  ["Tue, Nov 24", "Nov 24", 102, 240],
];

export const INCIDENTS: {
  title: string;
  service: string;
  date: string;
  duration: string;
  severity: "degraded" | "outage";
}[] = [
  {
    title: "Delayed payroll exports",
    service: "Payroll exports",
    date: "Nov 21",
    duration: "48 min",
    severity: "degraded",
  },
  {
    title: "Webhook deliveries retried",
    service: "Webhooks",
    date: "Nov 13",
    duration: "1 h 12 min",
    severity: "degraded",
  },
  { title: "API errors in Europe", service: "API", date: "Oct 28", duration: "23 min", severity: "outage" },
  {
    title: "Mobile sync slow on Android",
    service: "Mobile sync",
    date: "Oct 3",
    duration: "2 h 5 min",
    severity: "degraded",
  },
];

// Integrations

export type IntegrationCategory = "Communication" | "Data" | "Storage";
export interface Integration {
  name: string;
  description: string;
  category: IntegrationCategory;
  tone: Tone;
  /** Absent when the app is not connected. */
  sync?: { label: string; on: boolean };
}

export const INTEGRATIONS: Integration[] = [
  {
    name: "Slack",
    description: "Post rota changes and shift swaps to team channels.",
    category: "Communication",
    tone: "orchid",
    sync: { label: "Synced 2m ago", on: true },
  },
  {
    name: "Gmail",
    description: "Send schedules and reminders from your own address.",
    category: "Communication",
    tone: "rose",
    sync: { label: "Synced 14m ago", on: true },
  },
  {
    name: "Zoom",
    description: "Add a meeting link to every interview and review shift.",
    category: "Communication",
    tone: "sky",
  },
  {
    name: "Snowflake",
    description: "Load hours, shifts and labour cost into your warehouse.",
    category: "Data",
    tone: "sky",
    sync: { label: "Synced 38m ago", on: true },
  },
  { name: "Mixpanel", description: "Track how managers build and publish rotas.", category: "Data", tone: "violet" },
  { name: "Google Analytics", description: "Attribute trial sign-ups to campaigns.", category: "Data", tone: "amber" },
  {
    name: "Google Drive",
    description: "Export payroll reports to a shared folder.",
    category: "Storage",
    tone: "green",
    sync: { label: "Sync paused", on: false },
  },
  { name: "Dropbox", description: "Back up signed contracts and certificates.", category: "Storage", tone: "sky" },
  { name: "Amazon S3", description: "Archive audit logs to your own bucket.", category: "Storage", tone: "amber" },
];

// Developers

export const API_KEYS: {
  name: string;
  prefix: "live" | "test";
  last4: string;
  environment: "Production" | "Staging";
  createdBy: string;
  created: string;
  lastUsed: string;
}[] = [
  {
    name: "Production server",
    prefix: "live",
    last4: "9f2c",
    environment: "Production",
    createdBy: "Olivia Bennett",
    created: "2h ago",
    lastUsed: "1m ago",
  },
  {
    name: "Payroll sync",
    prefix: "live",
    last4: "41ab",
    environment: "Production",
    createdBy: "Daniel Kim",
    created: "Sep 21",
    lastUsed: "6m ago",
  },
  {
    name: "Data warehouse",
    prefix: "live",
    last4: "c07e",
    environment: "Production",
    createdBy: "Chloe Nguyen",
    created: "Jul 7",
    lastUsed: "3h ago",
  },
  {
    name: "Staging",
    prefix: "test",
    last4: "7d19",
    environment: "Staging",
    createdBy: "Nathan Cole",
    created: "Oct 24",
    lastUsed: "Yesterday",
  },
  {
    name: "Load testing",
    prefix: "test",
    last4: "e5f0",
    environment: "Staging",
    createdBy: "Marcus Johnson",
    created: "Aug 28",
    lastUsed: "Never",
  },
];

// Billing

export const PLAN = { name: "Growth", price: 350, seats: 25, seatPrice: 14, renews: "Dec 14, 2026" };
export const SEAT_USE = [
  { id: "engineering", label: "Engineering", value: 4 },
  { id: "product", label: "Product", value: 4 },
  { id: "sales", label: "Sales", value: 4 },
];
export const API_USE = [
  { id: "production", label: "Production", value: 1.42 },
  { id: "payroll", label: "Payroll sync", value: 0.31 },
  { id: "staging", label: "Staging", value: 0.11 },
];

// Analytics

export type AnalyticsRange = "30d" | "90d" | "12m";
export const ANALYTICS_RANGES: { value: AnalyticsRange; label: string; period: string }[] = [
  { value: "30d", label: "30 days", period: "Oct 26 to Nov 24, 2026" },
  { value: "90d", label: "90 days", period: "Aug 25 to Nov 24, 2026" },
  { value: "12m", label: "12 months", period: "Dec 2025 to Nov 2026" },
];

export const ANALYTICS_STATS: Record<AnalyticsRange, StatData[]> = {
  "30d": [
    { label: "Recurring revenue", value: 241800, prefix: "$", delta: "4.2% in 30 days", trend: "up", good: true },
    {
      label: "Net revenue retention",
      value: 102.4,
      suffix: "%",
      decimals: 1,
      delta: "Above the 100% line",
      trend: "up",
      good: true,
    },
    { label: "New customers", value: 3, delta: "From 61 trials", trend: "up", good: true },
    {
      label: "Revenue churn",
      value: 0.4,
      suffix: "%",
      decimals: 1,
      delta: "Down from 0.6%",
      trend: "down",
      good: true,
    },
  ],
  "90d": [
    { label: "Recurring revenue", value: 241800, prefix: "$", delta: "11.9% in 90 days", trend: "up", good: true },
    {
      label: "Net revenue retention",
      value: 106.8,
      suffix: "%",
      decimals: 1,
      delta: "Above the 100% line",
      trend: "up",
      good: true,
    },
    { label: "New customers", value: 9, delta: "From 184 trials", trend: "up", good: true },
    {
      label: "Revenue churn",
      value: 1.1,
      suffix: "%",
      decimals: 1,
      delta: "Down from 1.6%",
      trend: "down",
      good: true,
    },
  ],
  "12m": [
    { label: "Recurring revenue", value: 241800, prefix: "$", delta: "44.6% this year", trend: "up", good: true },
    {
      label: "Net revenue retention",
      value: 108.2,
      suffix: "%",
      decimals: 1,
      delta: "Above the 100% line",
      trend: "up",
      good: true,
    },
    { label: "New customers", value: 71, delta: "From 1,262 trials", trend: "up", good: true },
    {
      label: "Revenue churn",
      value: 4.8,
      suffix: "%",
      decimals: 1,
      delta: "Down from 6.1%",
      trend: "down",
      good: true,
    },
  ],
};

/** Weekly recurring revenue by plan: week, axis label, Starter, Growth, Scale, Enterprise. */
export const PLAN_WEEKS: [string, string, number, number, number, number][] = [
  ["Week of Sep 1", "Sep 1", 8670, 32794, 63952, 112483],
  ["Week of Sep 8", "Sep 8", 8708, 33155, 64448, 113655],
  ["Week of Sep 15", "Sep 15", 8821, 33479, 64775, 115133],
  ["Week of Sep 22", "Sep 22", 8879, 33831, 64957, 116111],
  ["Week of Sep 29", "Sep 29", 8975, 34256, 65574, 117277],
  ["Week of Oct 6", "Oct 6", 9033, 34550, 66243, 117474],
  ["Week of Oct 13", "Oct 13", 9128, 34921, 66768, 118589],
  ["Week of Oct 20", "Oct 20", 9219, 35261, 67574, 118670],
  ["Week of Oct 27", "Oct 27", 9315, 35811, 67974, 119478],
  ["Week of Nov 3", "Nov 3", 9374, 36160, 68742, 121095],
  ["Week of Nov 10", "Nov 10", 9461, 36520, 69295, 121816],
  ["Week of Nov 17", "Nov 17", 9538, 36844, 69739, 123546],
  ["Week of Nov 24", "Nov 24", 9600, 37200, 70400, 124600],
];

/** Weekly new and churned recurring revenue. The demo lists only new revenue; churn is generated. */
export const MOVEMENT_WEEKS = PLAN_WEEKS.map(([week, axis], index) => ({
  week,
  axis,
  new: [3019, 2504, 1768, 1719, 1699, 1629, 1862, 2573, 3133, 3992, 3431, 3731, 2470][index],
  churned: [820, 640, 1120, 450, 980, 700, 560, 1310, 620, 880, 410, 760, 590][index],
}));

export const FUNNEL = [
  { label: "Started a trial", value: 184 },
  { label: "Built a first rota", value: 121 },
  { label: "Invited their team", value: 88 },
  { label: "Became paying", value: 52 },
];

export const EXPANSION: { company: CompanyId; plan: Plan; amount: number; growth: number; seed: number }[] = [
  { company: "meridian", plan: "Enterprise", amount: 5600, growth: 35.9, seed: 3 },
  { company: "halcyon", plan: "Enterprise", amount: 4380, growth: 31.2, seed: 5 },
  { company: "tidewater", plan: "Enterprise", amount: 3650, growth: 30.1, seed: 7 },
  { company: "brightline", plan: "Scale", amount: 2430, growth: 33.8, seed: 9 },
  { company: "lumen", plan: "Scale", amount: 1680, growth: 32.1, seed: 13 },
  { company: "vantage", plan: "Growth", amount: 740, growth: 31.3, seed: 17 },
];

export const expansionTrend = (seed: number): number[] => series(seed, 12, 20, 1, 1.6);

// Notifications in the header bell.

export const NOTIFICATIONS = [
  {
    id: "n1",
    title: "Orbital Payroll's card was declined",
    description: "Second attempt. Next retry Nov 26.",
    time: "2h ago",
    tone: "warning" as const,
  },
  {
    id: "n2",
    title: "Nathan Cole sent SAML single sign-on to review",
    description: "You're a reviewer on this project.",
    time: "39m ago",
    tone: "info" as const,
  },
  {
    id: "n3",
    title: "Halcyon Freight moved to Enterprise",
    description: "+$4,200 MRR from 120 extra seats.",
    time: "12m ago",
    tone: "success" as const,
  },
];
