import {
  CheckCircle2,
  FileCode2,
  Folder,
  GitBranch,
  Inbox,
  Plus,
  Rocket,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tag,
  User,
} from "lucide-react";
import { useMemo, useState } from "react";

import { AvatarGroup } from "@/components/arc/avatar-group/avatar-group";
import type { AvatarGroupMember } from "@/components/arc/avatar-group/avatar-group";
import { Avatar } from "@/components/arc/avatar/avatar";
import { Badge } from "@/components/arc/badge/badge";
import type { BadgeColor, BadgeTone } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { CardStack } from "@/components/arc/card-stack/card-stack";
import { Card } from "@/components/arc/card/card";
import { Carousel } from "@/components/arc/carousel/carousel";
import { ChatThread } from "@/components/arc/chat-thread/chat-thread";
import type { ChatMessage, ChatParticipant } from "@/components/arc/chat-thread/chat-thread";
import { CodeBlock } from "@/components/arc/code-block/code-block";
import { CommentThread } from "@/components/arc/comment-thread/comment-thread";
import type { CommentAuthor, ThreadComment } from "@/components/arc/comment-thread/comment-thread";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { FilterToolbar } from "@/components/arc/filter-toolbar/filter-toolbar";
import type { FilterChip, FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { ImageCompare } from "@/components/arc/image-compare/image-compare";
import { JsonViewer } from "@/components/arc/json-viewer/json-viewer";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { Pagination } from "@/components/arc/pagination/pagination";
import { ReorderableList } from "@/components/arc/reorderable-list/reorderable-list";
import type { ReorderableItem } from "@/components/arc/reorderable-list/reorderable-list";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import type { DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import { Timeline } from "@/components/arc/timeline/timeline";
import type { TimelineEvent } from "@/components/arc/timeline/timeline";
import { TreeTable } from "@/components/arc/tree-table/tree-table";
import type { TreeTableColumn, TreeTableRow } from "@/components/arc/tree-table/tree-table";
import { TreeView } from "@/components/arc/tree-view/tree-view";
import type { TreeNode } from "@/components/arc/tree-view/tree-view";

import { DemoStage } from "../DemoStage";
import { media } from "../media";
import { tw } from "../tw";

const TEAM_MEMBERS: AvatarGroupMember[] = [
  { name: "Emma Collins", src: media("people/emma-collins.svg"), status: "online" },
  { name: "Marcus Johnson", src: media("people/marcus-johnson.svg"), status: "online" },
  { name: "Jasmine Brooks", src: media("people/jasmine-brooks.svg"), status: "offline" },
  { name: "Olivia Bennett", src: media("people/olivia-bennett.svg"), status: "online" },
  { name: "Sofia Ramirez", src: media("people/sofia-ramirez.svg"), status: "offline" },
  { name: "Daniel Kim", src: media("people/daniel-kim.svg"), status: "online" },
];

const BADGE_STATUSES: { label: string; tone: BadgeTone }[] = [
  { label: "Queued", tone: "neutral" },
  { label: "Building", tone: "info" },
  { label: "Deployed", tone: "success" },
  { label: "Needs review", tone: "warning" },
  { label: "Failed", tone: "danger" },
];

const BADGE_COLORS: BadgeColor[] = ["teal", "sky", "orchid", "violet", "rose", "amber"];

type MetricPeriod = "7d" | "30d" | "90d";

interface MetricSnapshot {
  mrr: number;
  mrrChange: string;
  conversion: number;
  conversionChange: string;
  latency: number;
  latencyChange: string;
  context: string;
}

const METRIC_SNAPSHOTS: Record<MetricPeriod, MetricSnapshot> = {
  "7d": {
    mrr: 48200,
    mrrChange: "+4.2%",
    conversion: 4.8,
    conversionChange: "+0.3 pts",
    latency: 84,
    latencyChange: "-11 ms",
    context: "Past 7 days",
  },
  "30d": {
    mrr: 192400,
    mrrChange: "+12.6%",
    conversion: 5.1,
    conversionChange: "+0.7 pts",
    latency: 91,
    latencyChange: "-6 ms",
    context: "Past 30 days",
  },
  "90d": {
    mrr: 548900,
    mrrChange: "+28.4%",
    conversion: 5.4,
    conversionChange: "+1.2 pts",
    latency: 96,
    latencyChange: "-18 ms",
    context: "Past 90 days",
  },
};

const FILE_TREE_NODES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    icon: <Folder className={tw("size-3.5")} aria-hidden="true" />,
    children: [
      {
        id: "src/app",
        label: "app",
        icon: <Folder className={tw("size-3.5")} aria-hidden="true" />,
        children: [
          {
            id: "src/app/layout.tsx",
            label: "layout.tsx",
            icon: <FileCode2 className={tw("size-3.5")} aria-hidden="true" />,
          },
          {
            id: "src/app/page.tsx",
            label: "page.tsx",
            icon: <FileCode2 className={tw("size-3.5")} aria-hidden="true" />,
          },
        ],
      },
      {
        id: "src/components",
        label: "components",
        icon: <Folder className={tw("size-3.5")} aria-hidden="true" />,
        children: [
          {
            id: "src/components/button.tsx",
            label: "button.tsx",
            icon: <FileCode2 className={tw("size-3.5")} aria-hidden="true" />,
          },
          {
            id: "src/components/card.tsx",
            label: "card.tsx",
            icon: <FileCode2 className={tw("size-3.5")} aria-hidden="true" />,
          },
          {
            id: "src/components/tree-view.tsx",
            label: "tree-view.tsx",
            icon: <FileCode2 className={tw("size-3.5")} aria-hidden="true" />,
          },
        ],
      },
    ],
  },
  {
    id: "public",
    label: "public",
    icon: <Folder className={tw("size-3.5")} aria-hidden="true" />,
    children: [
      { id: "public/compare-light.svg", label: "compare-light.svg" },
      { id: "public/compare-dark.svg", label: "compare-dark.svg" },
    ],
  },
];

const FILTER_FIELDS: FilterField[] = [
  {
    id: "status",
    label: "Status",
    icon: <Tag className={tw("size-3.5")} aria-hidden="true" />,
    options: [
      { value: "Active", hint: 18 },
      { value: "In review", hint: 7 },
      { value: "Blocked", hint: 3 },
      { value: "Shipped", hint: 42 },
    ],
  },
  {
    id: "priority",
    label: "Priority",
    icon: <Sparkles className={tw("size-3.5")} aria-hidden="true" />,
    options: ["Urgent", "High", "Normal", "Low"],
  },
  {
    id: "owner",
    label: "Owner",
    icon: <User className={tw("size-3.5")} aria-hidden="true" />,
    options: ["Emma Collins", "Marcus Johnson", "Olivia Bennett", "Daniel Kim"],
  },
  {
    id: "region",
    label: "Region",
    options: ["US-East", "EU-West", "AP-South"],
  },
];

interface ProjectRow extends Record<string, unknown> {
  id: string;
  name: string;
  owner: string;
  status: "Active" | "Review" | "Paused";
  requests: number;
  uptime: number;
}

const PROJECT_ROWS: ProjectRow[] = [
  { id: "p1", name: "Checkout Flow v3", owner: "Emma Collins", status: "Active", requests: 142800, uptime: 99.98 },
  { id: "p2", name: "Realtime Sync Engine", owner: "Marcus Johnson", status: "Active", requests: 98420, uptime: 99.95 },
  { id: "p3", name: "Design Token Pipeline", owner: "Olivia Bennett", status: "Review", requests: 31200, uptime: 99.9 },
  { id: "p4", name: "Billing Ledger Export", owner: "Daniel Kim", status: "Paused", requests: 12450, uptime: 99.72 },
  { id: "p5", name: "Edge Image Proxy", owner: "Sofia Ramirez", status: "Active", requests: 215600, uptime: 99.99 },
];

const PROJECT_COLUMNS: DataColumn<ProjectRow>[] = [
  { key: "name", label: "Service", sortable: true },
  { key: "owner", label: "Owner", sortable: true },
  {
    key: "status",
    label: "Status",
    sortable: true,
    render: (value) => {
      const text = String(value);
      const tone: BadgeTone = text === "Active" ? "success" : text === "Review" ? "info" : "warning";
      return (
        <Badge tone={tone} size="sm" dot>
          {text}
        </Badge>
      );
    },
  },
  {
    key: "requests",
    label: "Req / day",
    sortable: true,
    numeric: true,
    render: (value) => Number(value).toLocaleString("en-US"),
  },
  {
    key: "uptime",
    label: "Uptime",
    sortable: true,
    numeric: true,
    render: (value) => `${Number(value).toFixed(2)}%`,
  },
];

interface ModuleNodeData {
  name: string;
  kind: "Package" | "Directory" | "Module";
  owner: string;
  sizeKb: number;
}

const TREE_TABLE_ROWS: TreeTableRow<ModuleNodeData>[] = [
  {
    id: "core",
    data: { name: "@arc/core", kind: "Package", owner: "Emma Collins", sizeKb: 42 },
    children: [
      { id: "core-tokens", data: { name: "motion-tokens.ts", kind: "Module", owner: "Emma Collins", sizeKb: 4 } },
      { id: "core-theme", data: { name: "foundation.css", kind: "Module", owner: "Olivia Bennett", sizeKb: 16 } },
      { id: "core-hooks", data: { name: "use-measure.ts", kind: "Module", owner: "Marcus Johnson", sizeKb: 22 } },
    ],
  },
  {
    id: "charts",
    data: { name: "@arc/charts", kind: "Package", owner: "Daniel Kim", sizeKb: 86 },
    children: [
      { id: "charts-line", data: { name: "line-chart.tsx", kind: "Module", owner: "Daniel Kim", sizeKb: 31 } },
      { id: "charts-donut", data: { name: "donut-chart.tsx", kind: "Module", owner: "Daniel Kim", sizeKb: 28 } },
      { id: "charts-treemap", data: { name: "treemap.tsx", kind: "Module", owner: "Sofia Ramirez", sizeKb: 27 } },
    ],
  },
  {
    id: "lazy-plugins",
    data: { name: "@arc/plugins (lazy)", kind: "Directory", owner: "Jasmine Brooks", sizeKb: 34 },
    hasChildren: true,
  },
];

const TREE_TABLE_COLUMNS: TreeTableColumn<ModuleNodeData>[] = [
  {
    id: "name",
    header: "Name",
    width: "minmax(0, 2fr)",
    sortValue: (row) => row.name,
    cell: (row) => <span className={tw("font-medium text-foreground")}>{row.name}</span>,
  },
  {
    id: "kind",
    header: "Type",
    width: "110px",
    sortValue: (row) => row.kind,
    cell: (row) => (
      <Badge tone={row.kind === "Package" ? "info" : "neutral"} size="sm">
        {row.kind}
      </Badge>
    ),
  },
  {
    id: "owner",
    header: "Owner",
    width: "140px",
    hideBelow: 560,
    sortValue: (row) => row.owner,
    cell: (row) => <span className={tw("text-muted-foreground")}>{row.owner}</span>,
  },
  {
    id: "sizeKb",
    header: "Size",
    width: "90px",
    align: "end",
    sortValue: (row) => row.sizeKb,
    cell: (row) => <span className={tw("font-mono text-xs tabular-nums")}>{row.sizeKb} KB</span>,
  },
];

const SAMPLE_CODE = `import { useState } from "react";
import { Button } from "@/components/arc/button/button";
import { Badge } from "@/components/arc/badge/badge";

export function ReleaseGate({ version }: { version: string }) {
  const [approved, setApproved] = useState(false);

  return (
    <div className={tw("flex items-center justify-between gap-4 rounded-xl border p-4")}>
      <div className={tw("flex items-center gap-2.5")}>
        <span className={tw("font-medium")}>Release {version}</span>
        <Badge tone={approved ? "success" : "warning"} dot>
          {approved ? "Approved" : "Pending sign-off"}
        </Badge>
      </div>
      <Button
        variant={approved ? "secondary" : "primary"}
        onClick={() => setApproved((prev) => !prev)}
      >
        {approved ? "Revoke" : "Approve release"}
      </Button>
    </div>
  );
}`;

const SAMPLE_JSON = {
  release: {
    id: "rel_2026_11_27",
    version: "2.4.0",
    channel: "production",
    verified: true,
    rolloutPercent: 100,
  },
  regions: [
    { code: "iad1", healthy: true, p95Ms: 42, replicas: 6 },
    { code: "fra1", healthy: true, p95Ms: 38, replicas: 4 },
    { code: "sin1", healthy: true, p95Ms: 61, replicas: 3 },
  ],
  flags: {
    springTransitions: true,
    morphingDialogs: true,
    experimentalGrid: false,
    fallbackMode: null,
  },
};

const INITIAL_BACKLOG: ReorderableItem[] = [
  { id: "b1", title: "Audit keyboard focus rings", detail: "Verify tab order on all overlays" },
  { id: "b2", title: "Ship dark-mode chart tokens", detail: "Contrast check across 8 accents" },
  { id: "b3", title: "Optimize hero image srcset", detail: "Reduce LCP below 1.2s on mobile" },
  { id: "b4", title: "Publish v2.4 changelog entry", detail: "Include interactive GIFs and notes" },
  { id: "b5", title: "Add E2E Playwright coverage", detail: "Cover all 9 playground routes" },
];

interface StudioSlide {
  id: string;
  title: string;
  location: string;
  caption: string;
  image: string;
}

const GALLERY_SLIDES: StudioSlide[] = [
  {
    id: "living-room",
    title: "Northlight Residence",
    location: "Copenhagen",
    caption: "Warm oak millwork paired with diffused clerestory daylight.",
    image: media("photos/living-room.jpg"),
  },
  {
    id: "mountain-ridges",
    title: "Dolomite Ridge Line",
    location: "South Tyrol",
    caption: "High-altitude ridgelines photographed just before blue hour.",
    image: media("photos/mountain-ridges.jpg"),
  },
  {
    id: "alpine-lake",
    title: "Mirror Basin",
    location: "Engadin",
    caption: "Glacial stillness reflecting early autumn larch forests.",
    image: media("photos/alpine-lake.jpg"),
  },
  {
    id: "concert-hall",
    title: "Harbour Acoustics Hall",
    location: "Hamburg",
    caption: "Sculpted acoustic timber panels tuned for chamber music.",
    image: media("photos/concert-hall.jpg"),
  },
];

const BASE_NOW = Date.UTC(2026, 10, 27, 16, 0, 0);

const INITIAL_TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "ev-1",
    at: BASE_NOW - 12 * 60 * 1000,
    actor: "Emma Collins",
    title: "merged PR #418 — Spring layout primitives into main",
    meta: "commit 9f4c2a · 14 files changed",
    avatar: media("people/emma-collins.svg"),
    detail: (
      <p className={tw("text-xs leading-relaxed text-muted-foreground")}>
        Added shared width-morphing observers and reduced-motion fallbacks across Badge, Card, and Button components.
      </p>
    ),
  },
  {
    id: "ev-2",
    at: BASE_NOW - 55 * 60 * 1000,
    title: "Production deploy #2048 succeeded across 3 regions",
    meta: "iad1 · fra1 · sin1 — 41s build",
    icon: <Rocket className={tw("size-3.5")} aria-hidden="true" />,
    tone: "success",
  },
  {
    id: "ev-3",
    at: BASE_NOW - 3 * 60 * 60 * 1000,
    actor: "Marcus Johnson",
    title: "opened branch feat/treemap-zoom",
    meta: "from main",
    avatar: media("people/marcus-johnson.svg"),
    icon: <GitBranch className={tw("size-3.5")} aria-hidden="true" />,
  },
  {
    id: "ev-4",
    at: BASE_NOW - 26 * 60 * 60 * 1000,
    title: "Rate limit threshold alert triggered on staging API",
    meta: "Auto-recovered after 2m 14s",
    icon: <ShieldAlert className={tw("size-3.5")} aria-hidden="true" />,
    tone: "danger",
    detail: (
      <p className={tw("text-xs leading-relaxed text-muted-foreground")}>
        Load test burst reached 1,450 req/s on /v2/events. Burst allowance raised to 2,000 req/s.
      </p>
    ),
  },
];

const CHAT_PARTICIPANTS: ChatParticipant[] = [
  { id: "emma", name: "Emma Collins", avatar: media("people/emma-collins.svg") },
  { id: "marcus", name: "Marcus Johnson", avatar: media("people/marcus-johnson.svg") },
  { id: "olivia", name: "Olivia Bennett", avatar: media("people/olivia-bennett.svg") },
];

const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "m1",
    authorId: "marcus",
    text: "Morning! I uploaded the refreshed living-room hero crop for the case study card.",
    createdAt: BASE_NOW - 40 * 60 * 1000,
    attachments: [
      {
        id: "att1",
        name: "living-room.jpg",
        kind: "image",
        url: media("photos/living-room.jpg"),
        width: 800,
        height: 533,
        alt: "Sunlit living room hero preview",
      },
    ],
    reactions: [{ emoji: "🔥", count: 2, mine: true }],
  },
  {
    id: "m2",
    authorId: "emma",
    text: "Looks super crisp — the warm oak tones balance well against both light and dark themes.",
    createdAt: BASE_NOW - 36 * 60 * 1000,
    status: "read",
  },
  {
    id: "m3",
    authorId: "olivia",
    text: "Agreed! I just checked the contrast ratios on the overlay caption and we pass AAA.",
    createdAt: BASE_NOW - 14 * 60 * 1000,
    reactions: [{ emoji: "✅", count: 1, mine: false }],
  },
];

const COMMENT_AUTHORS: CommentAuthor[] = [
  { id: "sofia", name: "Sofia Ramirez", avatar: media("people/sofia-ramirez.svg") },
  { id: "daniel", name: "Daniel Kim", avatar: media("people/daniel-kim.svg") },
  { id: "jasmine", name: "Jasmine Brooks", avatar: media("people/jasmine-brooks.svg") },
];

const INITIAL_COMMENTS: ThreadComment[] = [
  {
    id: "c1",
    author: { id: "daniel", name: "Daniel Kim", avatar: media("people/daniel-kim.svg") },
    body: "Should we keep the sticky table header pinned on narrow screens too? @Sofia Ramirez what do you think?",
    createdAt: "2h",
    reactions: [{ emoji: "👍", users: ["sofia", "jasmine"] }],
    replies: [
      {
        id: "c1-r1",
        author: { id: "sofia", name: "Sofia Ramirez", avatar: media("people/sofia-ramirez.svg") },
        body: "Yes, pinning it helps when scanning long datasets. We can hide the owner column below 560px so columns stay readable.",
        createdAt: "1h",
        reactions: [{ emoji: "🎉", users: ["daniel"] }],
      },
    ],
  },
  {
    id: "c2",
    author: { id: "jasmine", name: "Jasmine Brooks", avatar: media("people/jasmine-brooks.svg") },
    body: "Tested keyboard navigation with VoiceOver — arrow keys and Space selection work cleanly.",
    createdAt: "35m",
  },
];

async function loadLazyTreeChildren(row: TreeTableRow<ModuleNodeData>): Promise<TreeTableRow<ModuleNodeData>[]> {
  await new Promise((resolve) => {
    window.setTimeout(resolve, 450);
  });
  return [
    {
      id: `${row.id}-analytics`,
      data: { name: "analytics-bridge.ts", kind: "Module", owner: "Jasmine Brooks", sizeKb: 19 },
    },
    {
      id: `${row.id}-export`,
      data: { name: "csv-exporter.ts", kind: "Module", owner: "Jasmine Brooks", sizeKb: 15 },
    },
  ];
}

export function DataDemos() {
  // AvatarGroup state
  const [groupMax, setGroupMax] = useState("4");
  const [groupSize, setGroupSize] = useState<"sm" | "md" | "lg">("md");

  // Badge morphing state
  const [badgeIdx, setBadgeIdx] = useState(0);
  const currentBadge = BADGE_STATUSES[badgeIdx] ?? { label: "Queued", tone: "neutral" as BadgeTone };

  // Card status state
  const [cardStatusIdx, setCardStatusIdx] = useState(0);
  const cardStatuses = ["Updated 2 hours ago", "Synced just now", "Approved by Emma"];
  const currentCardStatus = cardStatuses[cardStatusIdx] ?? "Updated 2 hours ago";

  // MetricCard state
  const [metricPeriod, setMetricPeriod] = useState<MetricPeriod>("30d");
  const activeMetrics = METRIC_SNAPSHOTS[metricPeriod];

  // EmptyState interactive state
  const [hasCreatedReport, setHasCreatedReport] = useState(false);

  // TreeView state
  const [selectedTreeNode, setSelectedTreeNode] = useState<string>("src/components/tree-view.tsx");

  // Pagination state
  const [page, setPage] = useState(3);

  // FilterToolbar state
  const [filters, setFilters] = useState<FilterChip[]>([
    { id: "status", label: "Status", value: "Active" },
    { id: "priority", label: "Priority", value: "High" },
  ]);

  // SortableDataTable selection
  const [selectedProjects, setSelectedProjects] = useState<string[]>(["p1"]);

  // TreeTable lazy loader
  const [lastActivatedModule, setLastActivatedModule] = useState<string | null>(null);

  // JsonViewer selection/copy feedback
  const [jsonStatus, setJsonStatus] = useState<string>("Click any key or copy path/value.");

  // ReorderableList state
  const [backlog, setBacklog] = useState<ReorderableItem[]>(INITIAL_BACKLOG);

  // ImageCompare state
  const [compareOrientation, setCompareOrientation] = useState<"horizontal" | "vertical">("horizontal");
  const [compareScene, setCompareScene] = useState<"theme" | "photo">("theme");

  // CardStack state
  const [deckTallies, setDeckTallies] = useState({ shortlisted: 0, skipped: 0 });

  // Timeline state
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>(INITIAL_TIMELINE_EVENTS);
  const [extraEventCount, setExtraEventCount] = useState(0);

  // ChatThread state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [showTyping, setShowTyping] = useState(false);

  const pageSlice = useMemo(() => {
    const start = (page - 1) * 5 + 1;
    return Array.from({ length: 5 }, (_, idx) => `Record #${start + idx}`);
  }, [page]);

  const handleAddFilter = (chip: FilterChip) => {
    setFilters((prev) => {
      const exists = prev.some((item) => item.id === chip.id);
      if (exists) {
        return prev.map((item) => (item.id === chip.id ? chip : item));
      }
      return [...prev, chip];
    });
  };

  const handleAddTimelineEvent = () => {
    const nextNum = extraEventCount + 1;
    setExtraEventCount(nextNum);
    const nextEvent: TimelineEvent = {
      id: `live-${nextNum}`,
      at: BASE_NOW + nextNum * 60 * 1000,
      actor: "Olivia Bennett",
      title: `verified release checkpoint #${nextNum}`,
      meta: "Automated smoke suite passed",
      avatar: media("people/olivia-bennett.svg"),
      tone: "success",
    };
    setTimelineEvents((prev) => [nextEvent, ...prev]);
  };

  const handleSendChat = (draft: { text: string; files: File[] }) => {
    const trimmed = draft.text.trim();
    if (!trimmed && draft.files.length === 0) return;
    const nextMessage: ChatMessage = {
      id: `msg-${chatMessages.length + 1}`,
      authorId: "emma",
      text: trimmed || undefined,
      createdAt: BASE_NOW + (chatMessages.length + 1) * 60 * 1000,
      status: "sent",
      attachments: draft.files.map((file, idx) => ({
        id: `f-${chatMessages.length}-${idx}`,
        name: file.name,
        kind: file.type.startsWith("image/") ? "image" : "file",
        size: file.size,
      })),
    };
    setChatMessages((prev) => [...prev, nextMessage]);
  };

  const handleReactChat = (messageId: string, emoji: string) => {
    setChatMessages((prev) => {
      const next: ChatMessage[] = [];
      for (const msg of prev) {
        if (msg.id !== messageId) {
          next.push(msg);
          continue;
        }
        const reactions = msg.reactions ?? [];
        const existing = reactions.find((r) => r.emoji === emoji);
        const updated = existing
          ? reactions.reduce<NonNullable<ChatMessage["reactions"]>>((acc, r) => {
              if (r.emoji !== emoji) {
                acc.push(r);
                return acc;
              }
              const nextCount = existing.mine ? r.count - 1 : r.count + 1;
              if (nextCount > 0) {
                acc.push({ emoji: r.emoji, count: nextCount, mine: !existing.mine });
              }
              return acc;
            }, [])
          : [...reactions, { emoji, count: 1, mine: true }];
        next.push({ ...msg, reactions: updated });
      }
      return next;
    });
  };

  return (
    <div className={tw("flex flex-col gap-6")}>
      <DemoStage
        id="avatar"
        title="Avatar"
        description="Compact user identity marker with four sizes, status dots, and automatic initials fallback."
      >
        <div className={tw("flex flex-wrap items-center gap-6")}>
          <div className={tw("flex items-center gap-3")}>
            <Avatar name="Emma Collins" src={media("people/emma-collins.svg")} size="sm" status="online" />
            <Avatar name="Marcus Johnson" src={media("people/marcus-johnson.svg")} size="md" status="online" />
            <Avatar name="Jasmine Brooks" src={media("people/jasmine-brooks.svg")} size="lg" status="offline" />
            <Avatar name="Olivia Bennett" src={media("people/olivia-bennett.svg")} size="xl" status="online" />
          </div>
          <div className={tw("h-8 w-px bg-border")} aria-hidden="true" />
          <div className={tw("flex items-center gap-3")}>
            <Avatar name="Sofia Ramirez" size="md" status="online" />
            <Avatar name="Daniel Kim" size="lg" status="offline" />
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="avatar-group"
        title="Avatar group"
        description="Overlapping team avatar stack with configurable overflow cap and sizing."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Max visible avatars"
              value={groupMax}
              onValueChange={setGroupMax}
              options={[
                { value: "3", label: "Max 3" },
                { value: "4", label: "Max 4" },
                { value: "6", label: "All 6" },
              ]}
            />
            <SegmentedControl
              label="Avatar group size"
              value={groupSize}
              onValueChange={(next) => {
                if (next === "sm" || next === "md" || next === "lg") setGroupSize(next);
              }}
              options={[
                { value: "sm", label: "SM" },
                { value: "md", label: "MD" },
                { value: "lg", label: "LG" },
              ]}
            />
          </div>
        }
      >
        <AvatarGroup members={TEAM_MEMBERS} max={Number(groupMax)} size={groupSize} label="Design systems team" />
      </DemoStage>

      <DemoStage
        id="badge"
        title="Badge"
        description="Status tones, categorical colors, outlines, pills, and width-morphing label transitions."
        controls={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setBadgeIdx((prev) => (prev + 1) % BADGE_STATUSES.length)}
          >
            Cycle status
          </Button>
        }
      >
        <div className={tw("flex flex-col gap-4")}>
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <span className={tw("text-xs font-medium text-muted-foreground")}>Live morph:</span>
            <Badge tone={currentBadge.tone} dot pill>
              {currentBadge.label}
            </Badge>
          </div>
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="success" dot>
              Success
            </Badge>
            <Badge tone="info" dot>
              Info
            </Badge>
            <Badge tone="warning" outline>
              Warning
            </Badge>
            <Badge tone="danger" pill>
              Danger
            </Badge>
          </div>
          <div className={tw("flex flex-wrap items-center gap-2")}>
            {BADGE_COLORS.map((color) => (
              <Badge key={color} color={color} size="sm" pill>
                {color}
              </Badge>
            ))}
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="card"
        title="Card"
        description="Structured content surface with rising status text and click-to-open spring quick-look details."
        controls={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCardStatusIdx((prev) => (prev + 1) % cardStatuses.length)}
          >
            Update status text
          </Button>
        }
      >
        <div className={tw("grid gap-5 md:grid-cols-2")}>
          <Card
            title="Northlight Residence"
            description="Click anywhere on this card to morph it into a larger quick-look sheet."
            media={
              <img
                src={media("photos/living-room.jpg")}
                alt="Warm living room interior"
                className={tw("aspect-video w-full object-cover")}
              />
            }
            avatar={<Avatar name="Emma Collins" src={media("people/emma-collins.svg")} size="sm" />}
            meta="Emma Collins"
            status={currentCardStatus}
            details={
              <div className={tw("flex flex-col gap-3 text-sm text-muted-foreground")}>
                <p>
                  Completed architectural daylight study featuring white oak cabinetry, linen drapery, and acoustic
                  plaster ceilings.
                </p>
                <div className={tw("flex flex-wrap gap-2")}>
                  <Badge tone="success" size="sm" dot>
                    Published
                  </Badge>
                  <Badge color="amber" size="sm">
                    Interior
                  </Badge>
                  <Badge tone="neutral" size="sm">
                    Copenhagen
                  </Badge>
                </div>
              </div>
            }
          />

          <Card
            title="Mirror Basin Field Study"
            description="Static card pairing photography, owner metadata, and an explicit footer action."
            media={
              <img
                src={media("photos/alpine-lake.jpg")}
                alt="Calm alpine lake reflection"
                className={tw("aspect-video w-full object-cover")}
              />
            }
            avatar={<Avatar name="Marcus Johnson" src={media("people/marcus-johnson.svg")} size="sm" />}
            meta="Marcus Johnson"
            status="Engadin · 24 photos"
            action={
              <Button variant="secondary" size="sm">
                Open album
              </Button>
            }
          />
        </div>
      </DemoStage>

      <DemoStage
        id="metric-card"
        title="Metric card"
        description="KPI card pairing rolling values, period deltas, and context."
        controls={
          <SegmentedControl
            label="Metric period"
            value={metricPeriod}
            onValueChange={(next) => {
              if (next === "7d" || next === "30d" || next === "90d") setMetricPeriod(next);
            }}
            options={[
              { value: "7d", label: "7D" },
              { value: "30d", label: "30D" },
              { value: "90d", label: "90D" },
            ]}
          />
        }
      >
        <div className={tw("grid gap-4 sm:grid-cols-3")}>
          <MetricCard
            label="Net revenue"
            value={activeMetrics.mrr}
            suffix=" USD"
            change={activeMetrics.mrrChange}
            context={activeMetrics.context}
          />
          <MetricCard
            label="Activation rate"
            value={activeMetrics.conversion}
            suffix="%"
            change={activeMetrics.conversionChange}
            context={activeMetrics.context}
          />
          <MetricCard
            label="Edge p95 latency"
            value={activeMetrics.latency}
            suffix=" ms"
            change={activeMetrics.latencyChange}
            context={activeMetrics.context}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="empty-state"
        title="Empty state"
        description="Clear zero-state message with icon and actionable recovery button."
      >
        {hasCreatedReport ? (
          <div
            className={tw(
              "flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5",
            )}
          >
            <div className={tw("flex items-center gap-3")}>
              <CheckCircle2 className={tw("size-5 text-emerald-500")} aria-hidden="true" />
              <div>
                <p className={tw("text-sm font-medium text-foreground")}>Q4 Retention Report created</p>
                <p className={tw("text-xs text-muted-foreground")}>Ready for collaborators to inspect and comment.</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setHasCreatedReport(false)}>
              Reset empty state
            </Button>
          </div>
        ) : (
          <EmptyState
            icon={<Inbox className={tw("size-6")} aria-hidden="true" />}
            title="No saved reports yet"
            description="Build your first custom metric view or import a template to share weekly snapshots with the team."
            action={
              <Button variant="primary" size="sm" onClick={() => setHasCreatedReport(true)}>
                <Plus className={tw("size-3.5")} aria-hidden="true" />
                Create report
              </Button>
            }
          />
        )}
      </DemoStage>

      <DemoStage
        id="tree-view"
        title="Tree view"
        description="Expandable nested folder and file tree with keyboard arrow navigation."
      >
        <div className={tw("grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]")}>
          <TreeView
            nodes={FILE_TREE_NODES}
            defaultExpandedIds={["src", "src/components"]}
            onSelect={(node) => setSelectedTreeNode(node.id)}
            aria-label="Workspace files"
          />
          <div className={tw("flex flex-col justify-between rounded-lg border border-border bg-card p-4")}>
            <div className={tw("flex flex-col gap-1")}>
              <span className={tw("text-xs font-medium text-muted-foreground")}>Selected path</span>
              <code className={tw("font-mono text-xs break-all text-foreground")}>{selectedTreeNode}</code>
            </div>
            <p className={tw("text-xs text-muted-foreground")}>
              Use Arrow Up/Down to move focus and Arrow Left/Right to collapse or expand folders.
            </p>
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="pagination"
        title="Pagination"
        description="Page navigation with smart ellipsis bounds and keyboard support."
      >
        <div className={tw("flex flex-col gap-4")}>
          <div
            className={tw(
              "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground",
            )}
          >
            <span>
              Page <strong className={tw("font-medium text-foreground")}>{page}</strong> of 18
            </span>
            <span className={tw("font-mono")}>{pageSlice.join(" · ")}</span>
          </div>
          <Pagination page={page} pageCount={18} onPageChange={setPage} label="Dataset pages" />
        </div>
      </DemoStage>

      <DemoStage
        id="filter-toolbar"
        title="Filter toolbar"
        description="Composable filter chips paired with a morphing two-step field and value menu."
      >
        <div className={tw("flex flex-col gap-3")}>
          <FilterToolbar
            filters={filters}
            onRemove={(id) => setFilters((prev) => prev.filter((item) => item.id !== id))}
            onClearAll={() => setFilters([])}
            addFilter={{
              fields: FILTER_FIELDS,
              onAdd: handleAddFilter,
              label: "Add filter",
              align: "start",
            }}
          />
          <p className={tw("text-xs text-muted-foreground")}>
            {filters.length === 0
              ? "No active filters — showing all 70 issues."
              : `Matching issues with ${filters.map((f) => `${f.label}: ${f.value ?? "any"}`).join(" · ")}.`}
          </p>
        </div>
      </DemoStage>

      <DemoStage
        id="sortable-data-table"
        title="Sortable data table"
        description="Structured data table with column sorting, custom cell renderers, and row selection."
      >
        <SortableDataTable
          rows={PROJECT_ROWS}
          columns={PROJECT_COLUMNS}
          rowKey="id"
          caption="Production services"
          defaultSort={{ key: "requests", direction: "desc" }}
          selectable
          selectedKeys={selectedProjects}
          onSelectionChange={setSelectedProjects}
          itemName={{ one: "service", other: "services" }}
        />
      </DemoStage>

      <DemoStage
        id="tree-table"
        title="Tree table"
        description="Hierarchical table with nested rows, tri-state parent/child selection, sorting, and async child loading."
      >
        <div className={tw("flex flex-col gap-3")}>
          <TreeTable
            rows={TREE_TABLE_ROWS}
            columns={TREE_TABLE_COLUMNS}
            label="Arc UI package tree"
            defaultExpanded={["core"]}
            selectable
            defaultSelected={["core-tokens"]}
            loadChildren={loadLazyTreeChildren}
            rowLabel={(row) => row.name}
            onRowActivate={(row) => setLastActivatedModule(`${row.data.name} (${row.data.sizeKb} KB)`)}
          />
          {lastActivatedModule ? (
            <p className={tw("text-xs text-muted-foreground")}>
              Activated leaf module: <span className={tw("font-mono text-foreground")}>{lastActivatedModule}</span>
            </p>
          ) : (
            <p className={tw("text-xs text-muted-foreground")}>
              Expand <code className={tw("font-mono text-foreground")}>@arc/plugins (lazy)</code> to see async child
              loading.
            </p>
          )}
        </div>
      </DemoStage>

      <DemoStage
        id="code-block"
        title="Code block"
        description="Syntax-highlighted code block with header metadata, copy button, and expandable maxLines cap."
      >
        <CodeBlock code={SAMPLE_CODE} filename="src/components/release-gate.tsx" language="tsx" maxLines={12} />
      </DemoStage>

      <DemoStage
        id="json-viewer"
        title="JSON viewer"
        description="Searchable collapsible JSON tree inspector with copyable paths and values."
      >
        <div className={tw("flex flex-col gap-2.5")}>
          <JsonViewer
            data={SAMPLE_JSON}
            rootName="deployment"
            defaultExpandDepth={2}
            searchable
            copyable
            showPath
            maxHeight={320}
            onSelect={(detail) => setJsonStatus(`Selected ${detail.path} (${detail.type})`)}
            onCopy={(detail) => setJsonStatus(`Copied ${detail.kind}: ${detail.path}`)}
          />
          <p className={tw("font-mono text-xs text-muted-foreground")}>{jsonStatus}</p>
        </div>
      </DemoStage>

      <DemoStage
        id="reorderable-list"
        title="Reorderable list"
        description="Direct drag-and-drop list with spring layout transitions."
        controls={
          <Button variant="secondary" size="sm" onClick={() => setBacklog(INITIAL_BACKLOG)}>
            <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
            Reset order
          </Button>
        }
      >
        <div className={tw("flex flex-col gap-3")}>
          <ReorderableList items={backlog} onReorder={setBacklog} label="Sprint priorities" />
          <p className={tw("text-xs text-muted-foreground")}>
            Current top item:{" "}
            <strong className={tw("font-medium text-foreground")}>{backlog[0]?.title ?? "None"}</strong>
          </p>
        </div>
      </DemoStage>

      <DemoStage
        id="image-compare"
        title="Image compare"
        description="Interactive before/after split divider with horizontal and vertical orientations."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Comparison subject"
              value={compareScene}
              onValueChange={(next) => {
                if (next === "theme" || next === "photo") setCompareScene(next);
              }}
              options={[
                { value: "theme", label: "Light vs Dark" },
                { value: "photo", label: "Landscapes" },
              ]}
            />
            <SegmentedControl
              label="Split orientation"
              value={compareOrientation}
              onValueChange={(next) => {
                if (next === "horizontal" || next === "vertical") setCompareOrientation(next);
              }}
              options={[
                { value: "horizontal", label: "Horizontal" },
                { value: "vertical", label: "Vertical" },
              ]}
            />
          </div>
        }
      >
        <div className={tw("mx-auto max-w-2xl")}>
          <ImageCompare
            orientation={compareOrientation}
            aspectRatio="16 / 10"
            labels={compareScene === "theme" ? ["Light theme", "Dark theme"] : ["Mountain ridges", "Alpine lake"]}
            before={
              <img
                src={compareScene === "theme" ? media("compare-light.svg") : media("photos/mountain-ridges.jpg")}
                alt={compareScene === "theme" ? "Light interface preview" : "Mountain ridges"}
                className={tw("h-full w-full object-cover")}
              />
            }
            after={
              <img
                src={compareScene === "theme" ? media("compare-dark.svg") : media("photos/alpine-lake.jpg")}
                alt={compareScene === "theme" ? "Dark interface preview" : "Alpine lake"}
                className={tw("h-full w-full object-cover")}
              />
            }
          />
        </div>
      </DemoStage>

      <DemoStage
        id="carousel"
        title="Carousel"
        description="Draggable, keyboard-accessible slide strip with indicators and optional playback control."
      >
        <Carousel label="Featured locations" slideSize="min(78cqw, 360px)" interval={4500}>
          {GALLERY_SLIDES.map((slide) => (
            <figure key={slide.id} className={tw("overflow-hidden rounded-xl border border-border bg-card")}>
              <img src={slide.image} alt={slide.title} className={tw("aspect-video w-full object-cover")} />
              <figcaption className={tw("flex flex-col gap-1 p-4")}>
                <div className={tw("flex items-center justify-between gap-2")}>
                  <span className={tw("font-display text-sm font-medium text-foreground")}>{slide.title}</span>
                  <Badge tone="neutral" size="sm">
                    {slide.location}
                  </Badge>
                </div>
                <p className={tw("text-xs leading-relaxed text-muted-foreground")}>{slide.caption}</p>
              </figcaption>
            </figure>
          ))}
        </Carousel>
      </DemoStage>

      <DemoStage
        id="card-stack"
        title="Card stack"
        description="Swipeable card deck with directional throw stamps, keyboard actions, and undo."
        controls={
          <div className={tw("flex items-center gap-2 text-xs text-muted-foreground")}>
            <Badge tone="success" size="sm">
              Shortlisted: {deckTallies.shortlisted}
            </Badge>
            <Badge tone="neutral" size="sm">
              Skipped: {deckTallies.skipped}
            </Badge>
          </div>
        }
      >
        <div className={tw("mx-auto max-w-sm")}>
          <CardStack
            items={GALLERY_SLIDES}
            getKey={(item) => item.id}
            getLabel={(item) => item.title}
            labels={{ left: "Skip", right: "Shortlist" }}
            outcomes={{ left: "skipped", right: "shortlisted" }}
            onDecide={(_item, decision) => {
              setDeckTallies((prev) => ({
                shortlisted: prev.shortlisted + (decision === "right" ? 1 : 0),
                skipped: prev.skipped + (decision === "left" ? 1 : 0),
              }));
            }}
            onUndo={(_item, decision) => {
              setDeckTallies((prev) => ({
                shortlisted: Math.max(0, prev.shortlisted - (decision === "right" ? 1 : 0)),
                skipped: Math.max(0, prev.skipped - (decision === "left" ? 1 : 0)),
              }));
            }}
            onReset={() => setDeckTallies({ shortlisted: 0, skipped: 0 })}
            renderCard={(item) => (
              <div className={tw("flex flex-col overflow-hidden rounded-xl border border-border bg-card")}>
                <img src={item.image} alt={item.title} className={tw("aspect-[4/3] w-full object-cover")} />
                <div className={tw("flex flex-col gap-1 p-4")}>
                  <div className={tw("flex items-center justify-between gap-2")}>
                    <h3 className={tw("font-display text-sm font-medium text-foreground")}>{item.title}</h3>
                    <span className={tw("text-xs text-muted-foreground")}>{item.location}</span>
                  </div>
                  <p className={tw("text-xs leading-relaxed text-muted-foreground")}>{item.caption}</p>
                </div>
              </div>
            )}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="timeline"
        title="Timeline"
        description="Chronological activity log grouped by day with expandable details."
        controls={
          <Button variant="secondary" size="sm" onClick={handleAddTimelineEvent}>
            <Plus className={tw("size-3.5")} aria-hidden="true" />
            Push event
          </Button>
        }
      >
        <Timeline
          events={timelineEvents}
          now={BASE_NOW + extraEventCount * 60 * 1000}
          label="Release activity"
          maxHeight={340}
          defaultExpanded={["ev-1"]}
        />
      </DemoStage>

      <DemoStage
        id="chat-thread"
        title="Chat thread"
        description="Grouped conversation with image attachments, emoji reactions, read receipts, typing indicator, and live composer."
        controls={
          <Button variant="secondary" size="sm" onClick={() => setShowTyping((prev) => !prev)}>
            {showTyping ? "Stop typing indicator" : "Simulate typing"}
          </Button>
        }
      >
        <ChatThread
          participants={CHAT_PARTICIPANTS}
          currentUserId="emma"
          messages={chatMessages}
          typing={showTyping ? ["marcus"] : []}
          readBy={{ marcus: "m2", olivia: "m2" }}
          onSend={handleSendChat}
          onReact={handleReactChat}
          placeholder="Message design channel..."
          allowAttachments
          label="Design review chat"
        />
      </DemoStage>

      <DemoStage
        id="comment-thread"
        title="Comment thread"
        description="Threaded comments with nested replies, @mentions, reactions, inline edit/delete, and resolve state."
      >
        <CommentThread
          title="Table header behavior"
          defaultComments={INITIAL_COMMENTS}
          currentUser={COMMENT_AUTHORS[0] ?? { id: "sofia", name: "Sofia Ramirez" }}
          people={COMMENT_AUTHORS}
          placeholder="Add a comment or @mention a teammate..."
        />
      </DemoStage>
    </div>
  );
}
