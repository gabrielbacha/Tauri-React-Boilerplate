import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  FileText,
  Folder,
  Globe,
  Italic,
  Layers,
  RotateCcw,
  Shield,
  Sparkles,
  Strikethrough,
  Terminal,
  Underline,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { Calendar } from "@/components/arc/calendar/calendar";
import { Checkbox } from "@/components/arc/checkbox/checkbox";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import type { ChipOption } from "@/components/arc/chip-group/chip-group";
import { Combobox } from "@/components/arc/combobox/combobox";
import type { ComboboxOption } from "@/components/arc/combobox/combobox";
import { DatePicker } from "@/components/arc/date-picker/date-picker";
import { DateRangePicker } from "@/components/arc/date-range-picker/date-range-picker";
import type { DateRange } from "@/components/arc/date-range-picker/date-range-picker";
import { ExpandingSearch } from "@/components/arc/expanding-search/expanding-search";
import type { ExpandingSearchItem } from "@/components/arc/expanding-search/expanding-search";
import { FileDropzone } from "@/components/arc/file-dropzone/file-dropzone";
import type { FileDropzoneItem, FileDropzoneUpload } from "@/components/arc/file-dropzone/file-dropzone";
import { Input } from "@/components/arc/input/input";
import { MorphSelect } from "@/components/arc/morph-select/morph-select";
import type { MorphSelectItem } from "@/components/arc/morph-select/morph-select";
import { MultiSelect } from "@/components/arc/multi-select/multi-select";
import type { MultiSelectOption } from "@/components/arc/multi-select/multi-select";
import { NumberField } from "@/components/arc/number-field/number-field";
import { PasswordField } from "@/components/arc/password-field/password-field";
import { PasswordStrength } from "@/components/arc/password-strength/password-strength";
import type { PasswordStrengthResult } from "@/components/arc/password-strength/password-strength";
import { RadioCards } from "@/components/arc/radio-cards/radio-cards";
import type { RadioCardOption } from "@/components/arc/radio-cards/radio-cards";
import { RadioGroup } from "@/components/arc/radio-group/radio-group";
import { SearchField } from "@/components/arc/search-field/search-field";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Select } from "@/components/arc/select/select";
import { Switch } from "@/components/arc/switch/switch";
import { TagInput } from "@/components/arc/tag-input/tag-input";
import { Textarea } from "@/components/arc/textarea/textarea";
import { TimePicker } from "@/components/arc/time-picker/time-picker";
import { ToggleGroup, ToggleGroupItem } from "@/components/arc/toggle-group/toggle-group";

import { getItemsByCategory } from "../catalog";
import { DemoStage } from "../DemoStage";
import { media } from "../media";
import { tw } from "../tw";

const INPUT_ITEMS = getItemsByCategory("inputs");

const REGION_OPTIONS = [
  { value: "us-east", label: "US East (Virginia)" },
  { value: "eu-central", label: "EU Central (Frankfurt)" },
  { value: "me-central", label: "Middle East (Dubai)" },
  { value: "ap-northeast", label: "Asia Pacific (Tokyo)" },
  { value: "sa-east", label: "South America (São Paulo)", disabled: true },
];

const ASSIGNEE_ITEMS: MorphSelectItem[] = [
  {
    label: "Design Engineering",
    options: [
      {
        value: "olivia",
        label: "Olivia Bennett",
        meta: "UTC+0",
        keywords: "design systems tokens",
        icon: <img src={media("people/olivia-bennett.svg")} alt="" className={tw("size-5 rounded-full")} />,
      },
      {
        value: "marcus",
        label: "Marcus Johnson",
        meta: "UTC-5",
        keywords: "frontend react motion",
        icon: <img src={media("people/marcus-johnson.svg")} alt="" className={tw("size-5 rounded-full")} />,
      },
      {
        value: "chloe",
        label: "Chloe Nguyen",
        meta: "UTC+8",
        keywords: "brand icons svg",
        icon: <img src={media("people/chloe-nguyen.svg")} alt="" className={tw("size-5 rounded-full")} />,
      },
    ],
  },
  {
    label: "Platform",
    options: [
      {
        value: "daniel",
        label: "Daniel Kim",
        meta: "UTC-8",
        keywords: "api cloudflare workers",
        icon: <img src={media("people/daniel-kim.svg")} alt="" className={tw("size-5 rounded-full")} />,
      },
      {
        value: "sofia",
        label: "Sofia Ramirez",
        meta: "UTC+1",
        keywords: "accessibility qa",
        icon: <img src={media("people/sofia-ramirez.svg")} alt="" className={tw("size-5 rounded-full")} />,
      },
      {
        value: "mateo",
        label: "Mateo Alvarez",
        meta: "UTC-3",
        keywords: "performance bundler",
        icon: <img src={media("people/mateo-alvarez.svg")} alt="" className={tw("size-5 rounded-full")} />,
      },
    ],
  },
];

const FRAMEWORK_OPTIONS: ComboboxOption[] = [
  { value: "nextjs", label: "Next.js App Router", keywords: ["react", "vercel", "ssr"] },
  { value: "astro", label: "Astro Islands", keywords: ["content", "static", "mdx"] },
  { value: "vite", label: "Vite + React", keywords: ["spa", "fast", "esm"] },
  { value: "remix", label: "React Router v7", keywords: ["remix", "loaders"] },
  { value: "sveltekit", label: "SvelteKit", keywords: ["svelte", "runes"] },
  { value: "nuxt", label: "Nuxt 4", keywords: ["vue", "nitro"] },
];

const STACK_OPTIONS: MultiSelectOption[] = [
  { value: "typescript", label: "TypeScript" },
  { value: "tailwind", label: "Tailwind CSS" },
  { value: "motion", label: "Motion" },
  { value: "radix", label: "Radix Primitives" },
  { value: "oxlint", label: "Oxlint" },
  { value: "playwright", label: "Playwright" },
];

const COMPUTE_RADIO_CARDS: RadioCardOption[] = [
  {
    value: "edge",
    label: "Edge Workers",
    description: "Sub-20ms cold starts across 300+ global locations.",
    meta: "$5 / mo",
    icon: <Globe className={tw("size-4")} />,
  },
  {
    value: "pro",
    label: "Dedicated Compute",
    description: "Persistent containers with regional NVMe storage.",
    meta: "$29 / mo",
    icon: <Zap className={tw("size-4")} />,
  },
  {
    value: "isolated",
    label: "Enterprise Enclave",
    description: "SOC 2 Type II isolated cluster with custom SLA.",
    meta: "Custom",
    icon: <Shield className={tw("size-4")} />,
    disabled: true,
    disabledReason: "Requires Enterprise seat",
  },
];

const TOPIC_CHIPS: ChipOption[] = [
  { value: "motion", label: "Motion" },
  { value: "a11y", label: "Accessibility" },
  { value: "forms", label: "Forms" },
  { value: "tokens", label: "Design Tokens" },
  { value: "charts", label: "Charts" },
  { value: "keyboard", label: "Keyboard Nav" },
  { value: "dark-mode", label: "Dark Mode" },
  { value: "ssr", label: "SSR Safe" },
];

const SEARCHABLE_DOCS = [
  { id: "d1", title: "Spring motion tokens", category: "Foundation" },
  { id: "d2", title: "Keyboard focus rings & WCAG 2.2", category: "Accessibility" },
  { id: "d3", title: "Theme accent custom properties", category: "Theming" },
  { id: "d4", title: "Controlled vs uncontrolled inputs", category: "Forms" },
  { id: "d5", title: "Calendar & date matcher API", category: "Pickers" },
];

const EXPANDING_ITEMS: ExpandingSearchItem[] = [
  {
    id: "e1",
    title: "Arc Design Tokens",
    meta: "Foundation · Updated 2h ago",
    group: "Docs",
    icon: <Sparkles className={tw("size-4")} />,
    keywords: ["colors", "css", "variables"],
  },
  {
    id: "e2",
    title: "Motion Presets",
    meta: "Library · spring.morph, spring.snappy",
    group: "Docs",
    icon: <Layers className={tw("size-4")} />,
    keywords: ["animation", "physics"],
  },
  {
    id: "e3",
    title: "Release 2.4 Changelog",
    meta: "Notes · 144 free items",
    group: "Docs",
    icon: <FileText className={tw("size-4")} />,
    keywords: ["updates", "free"],
  },
  {
    id: "e4",
    title: "arc-site",
    meta: "Workspace · Next.js 16 + Tailwind 4",
    group: "Projects",
    icon: <Folder className={tw("size-4")} />,
    keywords: ["playground", "lab"],
  },
  {
    id: "e5",
    title: "CLI Registry Installer",
    meta: "Tooling · pnpm dlx shadcn@latest add",
    group: "Tools",
    icon: <Terminal className={tw("size-4")} />,
    keywords: ["shadcn", "cli", "install"],
  },
  {
    id: "e6",
    title: "Oxlint Strict Rules",
    meta: "Config · Zero any, interface-first",
    group: "Tools",
    icon: <Code className={tw("size-4")} />,
    keywords: ["lint", "typescript"],
  },
];

const INITIAL_DROPZONE_ITEMS: FileDropzoneItem[] = [
  { id: "preset-1", name: "brand-guidelines-v2.pdf", size: 2_450_000, status: "uploaded" },
  { id: "preset-2", name: "hero-artwork.svg", size: 184_000, status: "uploaded" },
];

function formatIsoDate(date: Date | undefined): string {
  if (!date) return "None";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const UPLOAD_STEPS = [20, 48, 76, 100];

const handleSimulatedUpload: FileDropzoneUpload = (_item, { onProgress, signal }) =>
  new Promise<void>((resolve, reject) => {
    let index = 0;
    let timer = 0;

    const cleanup = () => {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    signal.addEventListener("abort", onAbort, { once: true });

    const tick = () => {
      const pct = UPLOAD_STEPS[index];
      if (pct === undefined) {
        cleanup();
        resolve();
        return;
      }
      onProgress(pct);
      index += 1;
      if (index >= UPLOAD_STEPS.length) {
        cleanup();
        resolve();
        return;
      }
      timer = window.setTimeout(tick, 220);
    };

    timer = window.setTimeout(tick, 220);
  });

export function InputsDemos() {
  // 1. Input
  const [workspaceName, setWorkspaceName] = useState("Imperfect Labs");
  const workspaceError = workspaceName.trim().length < 3 ? "Workspace name must be at least 3 characters." : undefined;

  // 2. Textarea
  const [releaseNotes, setReleaseNotes] = useState(
    "Added live interactive demos for every free Arc UI component with strict TypeScript verification.",
  );

  // 3. Select
  const [region, setRegion] = useState("me-central");

  // 4. MorphSelect
  const [assignee, setAssignee] = useState<string | null>("olivia");

  // 5. Combobox
  const [framework, setFramework] = useState("nextjs");

  // 6. MultiSelect
  const [stack, setStack] = useState<string[]>(["typescript", "tailwind", "motion"]);

  // 7. Checkbox
  const [checkAlerts, setCheckAlerts] = useState(true);
  const [checkDigest, setCheckDigest] = useState(false);
  const [checkAnalytics, setCheckAnalytics] = useState(true);

  // 8. Switch
  const [autoDeploy, setAutoDeploy] = useState(true);
  const [reducedMotionPreview, setReducedMotionPreview] = useState(false);

  // 9. RadioGroup
  const [visibility, setVisibility] = useState("team");

  // 10. RadioCards
  const [computeTier, setComputeTier] = useState<string | null>("edge");
  const [cardsLayout, setCardsLayout] = useState<"grid" | "list">("grid");

  // 11. SegmentedControl
  const [viewMode, setViewMode] = useState("preview");

  // 12. ToggleGroup
  const [alignment, setAlignment] = useState<string>("left");
  const [formatting, setFormatting] = useState<string[]>(["bold", "italic"]);

  // 13. ChipGroup
  const [selectedTopics, setSelectedTopics] = useState<string[]>(["motion", "a11y", "forms"]);

  // 14. NumberField
  const [seats, setSeats] = useState(12);
  const [budgetCap, setBudgetCap] = useState(250);

  // 15. PasswordField
  const [apiSecret, setApiSecret] = useState("arc-demo-secret-94");

  // 16. PasswordStrength
  const [newPassword, setNewPassword] = useState("ArcLab!2026");
  const [strengthResult, setStrengthResult] = useState<PasswordStrengthResult | null>(null);

  // 17. SearchField
  const [docQuery, setDocQuery] = useState("");
  const filteredDocs = useMemo(() => {
    const q = docQuery.trim().toLowerCase();
    if (!q) return SEARCHABLE_DOCS;
    return SEARCHABLE_DOCS.filter(
      (doc) => doc.title.toLowerCase().includes(q) || doc.category.toLowerCase().includes(q),
    );
  }, [docQuery]);

  // 18. ExpandingSearch
  const [lastExpandedPick, setLastExpandedPick] = useState("Click the search icon to expand");

  // 19. TagInput
  const [tags, setTags] = useState<string[]>(["design-system", "nextjs", "accessible"]);

  // 20. FileDropzone
  const [dropzoneCount, setDropzoneCount] = useState(INITIAL_DROPZONE_ITEMS.length);
  const [dropzoneKey, setDropzoneKey] = useState(0);

  // 21. Calendar
  const [calendarDate, setCalendarDate] = useState<Date | undefined>(() => new Date(2026, 10, 18));

  // 22. DatePicker
  const [launchDate, setLaunchDate] = useState<Date | undefined>(() => new Date(2026, 10, 27));

  // 23. DateRangePicker
  const [sprintRange, setSprintRange] = useState<DateRange | null>(() => ({
    start: new Date(2026, 10, 10),
    end: new Date(2026, 10, 24),
  }));

  // 24. TimePicker
  const [standupTime, setStandupTime] = useState("09:30");
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">("12h");

  return (
    <div className={tw("flex flex-col gap-8")}>
      <header className={tw("flex flex-col gap-4")}>
        <div className={tw("flex flex-wrap items-center gap-2")}>
          <Badge tone="neutral" size="sm">
            {INPUT_ITEMS.length} components
          </Badge>
          <Badge tone="success" size="sm" dot>
            Live controlled forms
          </Badge>
        </div>
        <h1 className={tw("font-display text-3xl font-medium tracking-tight text-foreground")}>Inputs &amp; Pickers</h1>
        <p className={tw("max-w-2xl text-sm leading-relaxed text-muted-foreground")}>
          Text inputs, dropdown and morphing selects, comboboxes, toggles, faceted chips, tag builders, file dropzones,
          calendars, and date/time pickers.
        </p>
        <div className={tw("flex flex-wrap gap-1.5")}>
          {INPUT_ITEMS.map((item) => (
            <a
              key={item.slug}
              href={`#${item.slug}`}
              className={tw(
                "rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {item.title}
            </a>
          ))}
        </div>
      </header>

      <div className={tw("flex flex-col gap-6")}>
        {/* 1. input */}
        <DemoStage
          id="input"
          title="Input"
          description="Single-line text input with accessible label, helper description, and live validation error state."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{workspaceName.length} chars</span>}
        >
          <div className={tw("grid max-w-2xl gap-4 sm:grid-cols-2")}>
            <Input
              label="Workspace name"
              description="Clear below 3 characters to preview the error state."
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              error={workspaceError}
              placeholder="Acme Studio"
            />
            <Input
              label="Custom domain"
              description="Read-only preview example."
              defaultValue="lab.uiarc.dev"
              readOnly
            />
          </div>
        </DemoStage>

        {/* 2. textarea */}
        <DemoStage
          id="textarea"
          title="Textarea"
          description="Multiline text area for descriptions and release notes with live character budget validation."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{releaseNotes.length}/160</span>}
        >
          <div className={tw("max-w-xl")}>
            <Textarea
              label="Release summary"
              description="Appears in the workspace changelog and notification digest."
              rows={3}
              value={releaseNotes}
              onChange={(event) => setReleaseNotes(event.target.value)}
              error={releaseNotes.length > 160 ? "Keep summary under 160 characters." : undefined}
              placeholder="Describe what shipped in this release..."
            />
          </div>
        </DemoStage>

        {/* 3. select */}
        <DemoStage
          id="select"
          title="Select"
          description="Compact accessible Radix-backed dropdown select with keyboard support and disabled options."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>value: {region}</span>}
        >
          <div className={tw("max-w-xs")}>
            <Select
              label="Primary region"
              description="Determines where your edge functions run by default."
              options={REGION_OPTIONS}
              value={region}
              onValueChange={setRegion}
            />
          </div>
        </DemoStage>

        {/* 4. morph-select */}
        <DemoStage
          id="morph-select"
          title="Morph select"
          description="Trigger morphs seamlessly into the grouped, searchable option panel with avatars, metadata, and a gliding highlight."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>assignee: {assignee ?? "none"}</span>
          }
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <MorphSelect
              label="Owner"
              items={ASSIGNEE_ITEMS}
              value={assignee}
              onValueChange={(val) => setAssignee(val)}
              searchable
              searchPlaceholder="Filter teammates..."
            />
          </div>
        </DemoStage>

        {/* 5. combobox */}
        <DemoStage
          id="combobox"
          title="Combobox"
          description="Filterable autocomplete input with spring-animated listbox height, keyword matching, and keyboard navigation."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>selected: {framework || "none"}</span>
          }
        >
          <div className={tw("max-w-sm")}>
            <Combobox
              label="Target framework"
              description="Try typing 'vercel', 'mdx', or 'vue' to match by keyword."
              options={FRAMEWORK_OPTIONS}
              value={framework}
              onValueChange={setFramework}
              placeholder="Search frameworks..."
            />
          </div>
        </DemoStage>

        {/* 6. multi-select */}
        <DemoStage
          id="multi-select"
          title="Multi-select"
          description="Pick multiple items with compact pills, overflow counter, and accessible keyboard menu."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{stack.length} selected</span>}
        >
          <div className={tw("max-w-md")}>
            <MultiSelect
              label="Core stack"
              description="Choose the packages included in your project template."
              options={STACK_OPTIONS}
              value={stack}
              onValueChange={setStack}
              maxVisible={3}
            />
          </div>
        </DemoStage>

        {/* 7. checkbox */}
        <DemoStage
          id="checkbox"
          title="Checkbox"
          description="Crisp binary choice controls with animated checkmark draw and optional descriptions."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              enabled: {[checkAlerts, checkDigest, checkAnalytics].filter(Boolean).length}/3
            </span>
          }
        >
          <div className={tw("flex flex-col gap-3.5")}>
            <Checkbox
              label="Deployment alerts"
              description="Notify the team channel when production builds finish."
              checked={checkAlerts}
              onCheckedChange={(checked) => setCheckAlerts(checked === true)}
            />
            <Checkbox
              label="Weekly digest email"
              description="Summary of active PRs and design token updates every Monday."
              checked={checkDigest}
              onCheckedChange={(checked) => setCheckDigest(checked === true)}
            />
            <Checkbox
              label="Anonymous telemetry"
              description="Help improve component interaction latency."
              checked={checkAnalytics}
              onCheckedChange={(checked) => setCheckAnalytics(checked === true)}
            />
          </div>
        </DemoStage>

        {/* 8. switch */}
        <DemoStage
          id="switch"
          title="Switch"
          description="Tactile spring toggle for immediate boolean settings."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              autoDeploy: {autoDeploy ? "on" : "off"}
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-center gap-6")}>
            <Switch label="Auto-deploy main branch" checked={autoDeploy} onCheckedChange={setAutoDeploy} />
            <Switch
              label="Simulate reduced motion"
              checked={reducedMotionPreview}
              onCheckedChange={setReducedMotionPreview}
            />
          </div>
        </DemoStage>

        {/* 9. radio-group */}
        <DemoStage
          id="radio-group"
          title="Radio group"
          description="Exclusive selection among a visible list of options with gliding active highlight."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>visibility: {visibility}</span>}
        >
          <div className={tw("max-w-md")}>
            <RadioGroup
              label="Project visibility"
              name="project-visibility"
              value={visibility}
              onValueChange={setVisibility}
              options={[
                {
                  value: "private",
                  label: "Private",
                  description: "Only invited collaborators can open this workspace.",
                },
                { value: "team", label: "Team", description: "Visible to every member in Imperfect Labs." },
                { value: "public", label: "Public", description: "Anyone with the link can inspect and fork." },
              ]}
            />
          </div>
        </DemoStage>

        {/* 10. radio-cards */}
        <DemoStage
          id="radio-cards"
          title="Radio cards"
          description="Rich option cards with sliding selection ring, icons, pricing metadata, and disabled reasons."
          controls={
            <Button size="sm" variant="ghost" onClick={() => setCardsLayout((l) => (l === "grid" ? "list" : "grid"))}>
              Layout: {cardsLayout}
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-3")}>
            <RadioCards
              aria-label="Compute tier"
              layout={cardsLayout}
              options={COMPUTE_RADIO_CARDS}
              value={computeTier}
              onValueChange={setComputeTier}
            />
            <p className={tw("font-mono text-xs text-muted-foreground")}>selected tier: {computeTier ?? "none"}</p>
          </div>
        </DemoStage>

        {/* 11. segmented-control */}
        <DemoStage
          id="segmented-control"
          title="Segmented control"
          description="Mutually exclusive view switch with a spring-gliding pill and optional accessory badges."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>mode: {viewMode}</span>}
        >
          <div className={tw("flex flex-col gap-4")}>
            <SegmentedControl
              label="Workspace view"
              value={viewMode}
              onValueChange={setViewMode}
              options={[
                { value: "preview", label: "Preview" },
                { value: "code", label: "Code" },
                {
                  value: "tokens",
                  label: "Tokens",
                  accessory: (
                    <Badge size="sm" tone="info">
                      12
                    </Badge>
                  ),
                },
                { value: "a11y", label: "A11y" },
              ]}
            />
          </div>
        </DemoStage>

        {/* 12. toggle-group */}
        <DemoStage
          id="toggle-group"
          title="Toggle group"
          description="Single-select gliding fill and multi-select joined fills for compact formatting toolbars."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              align: {alignment} · marks: {formatting.join(", ") || "none"}
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-center gap-5")}>
            <ToggleGroup type="single" label="Text alignment" value={alignment} onValueChange={setAlignment}>
              <ToggleGroupItem value="left" label="Align left">
                <AlignLeft className={tw("size-4")} />
              </ToggleGroupItem>
              <ToggleGroupItem value="center" label="Align center">
                <AlignCenter className={tw("size-4")} />
              </ToggleGroupItem>
              <ToggleGroupItem value="right" label="Align right">
                <AlignRight className={tw("size-4")} />
              </ToggleGroupItem>
            </ToggleGroup>

            <ToggleGroup type="multiple" label="Text style" value={formatting} onValueChange={setFormatting}>
              <ToggleGroupItem value="bold" label="Bold">
                <Bold className={tw("size-4")} />
              </ToggleGroupItem>
              <ToggleGroupItem value="italic" label="Italic">
                <Italic className={tw("size-4")} />
              </ToggleGroupItem>
              <ToggleGroupItem value="underline" label="Underline">
                <Underline className={tw("size-4")} />
              </ToggleGroupItem>
              <ToggleGroupItem value="strike" label="Strikethrough">
                <Strikethrough className={tw("size-4")} />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </DemoStage>

        {/* 13. chip-group */}
        <DemoStage
          id="chip-group"
          title="Chip group"
          description="Faceted filter chips that morph width smoothly and fold overflow behind a +N more toggle."
          controls={
            <Button size="sm" variant="ghost" onClick={() => setSelectedTopics([])}>
              Clear ({selectedTopics.length})
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-3")}>
            <ChipGroup
              label="Component topics"
              multiple
              maxVisible={5}
              options={TOPIC_CHIPS}
              value={selectedTopics}
              onValueChange={setSelectedTopics}
            />
            <p className={tw("font-mono text-xs text-muted-foreground")}>
              active filters: {selectedTopics.length > 0 ? selectedTopics.join(", ") : "none"}
            </p>
          </div>
        </DemoStage>

        {/* 14. number-field */}
        <DemoStage
          id="number-field"
          title="Number field"
          description="Bounded numeric input with stepper controls, dynamic affixes, limit hints, and optional label scrubbing."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              seats: {seats} · cap: ${budgetCap}
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-start gap-6")}>
            <NumberField
              label="Team seats"
              description="Drag the label sideways to scrub or use arrows."
              value={seats}
              onValueChange={setSeats}
              min={1}
              max={50}
              step={1}
              scrub
              suffix={(val) => (val === 1 ? " seat" : " seats")}
            />
            <NumberField
              label="Monthly cap"
              description="Steps by $25 (Shift+Arrow for $250)."
              value={budgetCap}
              onValueChange={setBudgetCap}
              min={50}
              max={5000}
              step={25}
              prefix="$"
              suffix=" USD"
            />
          </div>
        </DemoStage>

        {/* 15. password-field */}
        <DemoStage
          id="password-field"
          title="Password field"
          description="Masked password input with morphing eye reveal toggle."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>length: {apiSecret.length}</span>}
        >
          <div className={tw("max-w-sm")}>
            <PasswordField
              label="Signing secret"
              description="Toggle the eye button to inspect or mask the token."
              value={apiSecret}
              onChange={(event) => setApiSecret(event.target.value)}
              placeholder="Enter secret..."
            />
          </div>
        </DemoStage>

        {/* 16. password-strength */}
        <DemoStage
          id="password-strength"
          title="Password strength"
          description="Live 4-step strength meter and rolling rule checklist updating on every keystroke."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              {strengthResult ? `${strengthResult.label || "Empty"} (L${strengthResult.level})` : "Live check"}
            </span>
          }
        >
          <div className={tw("max-w-md")}>
            <PasswordStrength
              label="Create passphrase"
              value={newPassword}
              onValueChange={(next, result) => {
                setNewPassword(next);
                setStrengthResult(result);
              }}
              placeholder="At least 12 characters..."
            />
          </div>
        </DemoStage>

        {/* 17. search-field */}
        <DemoStage
          id="search-field"
          title="Search field"
          description="Search input with animated clear control that returns focus to the field while filtering live results."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              {filteredDocs.length}/{SEARCHABLE_DOCS.length} matches
            </span>
          }
        >
          <div className={tw("flex max-w-lg flex-col gap-3")}>
            <SearchField
              label="Filter guides"
              placeholder="Search motion, focus, tokens, calendar..."
              value={docQuery}
              onValueChange={setDocQuery}
            />
            <ul className={tw("divide-y divide-border rounded-lg border border-border bg-card")}>
              {filteredDocs.length === 0 ? (
                <li className={tw("px-4 py-3 text-xs text-muted-foreground")}>
                  No matching guides for &quot;{docQuery}&quot;.
                </li>
              ) : (
                filteredDocs.map((doc) => (
                  <li key={doc.id} className={tw("flex items-center justify-between gap-2 px-4 py-2.5 text-sm")}>
                    <span className={tw("text-foreground")}>{doc.title}</span>
                    <Badge tone="neutral" size="sm">
                      {doc.category}
                    </Badge>
                  </li>
                ))
              )}
            </ul>
          </div>
        </DemoStage>

        {/* 18. expanding-search */}
        <DemoStage
          id="expanding-search"
          title="Expanding search"
          description="Compact search button that springs open into a full grouped search surface with suggestions."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{lastExpandedPick}</span>}
        >
          <div
            className={tw(
              "flex min-h-20 items-center justify-between rounded-lg border border-border bg-card px-4 py-3",
            )}
          >
            <span className={tw("text-sm font-medium text-foreground")}>Workspace header preview</span>
            <ExpandingSearch
              label="Search docs and projects"
              placeholder="Search tokens, CLI, projects..."
              items={EXPANDING_ITEMS}
              suggestions={EXPANDING_ITEMS.slice(0, 3)}
              anchor="end"
              onSelect={(item) => setLastExpandedPick(`Selected: ${item.title}`)}
            />
          </div>
        </DemoStage>

        {/* 19. tag-input */}
        <DemoStage
          id="tag-input"
          title="Tag input"
          description="Turn typed words into removable chips with Enter/comma, Backspace selection, and spring-wrapped rows."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{tags.length} tags</span>}
        >
          <div className={tw("max-w-lg")}>
            <TagInput
              label="Registry tags"
              description="Press Enter or comma to add a tag. Press Backspace on an empty input to pick the last tag."
              value={tags}
              onValueChange={setTags}
              placeholder="Add keyword..."
            />
          </div>
        </DemoStage>

        {/* 20. file-dropzone */}
        <DemoStage
          id="file-dropzone"
          title="File dropzone"
          description="Drag-and-drop upload surface with size validation, simulated streaming progress, cancellation, and file list."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDropzoneKey((k) => k + 1);
                setDropzoneCount(INITIAL_DROPZONE_ITEMS.length);
              }}
            >
              <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
              <span>Reset ({dropzoneCount})</span>
            </Button>
          }
        >
          <div className={tw("max-w-xl")}>
            <FileDropzone
              key={dropzoneKey}
              label="Upload release assets"
              description="Drop files here or click to browse — uploads simulate real progress"
              note="Up to 6 files, 10 MB max per file"
              maxFiles={6}
              maxSize={10 * 1024 * 1024}
              defaultItems={INITIAL_DROPZONE_ITEMS}
              onUpload={handleSimulatedUpload}
              onFilesChange={(files) => setDropzoneCount(files.length + INITIAL_DROPZONE_ITEMS.length)}
            />
          </div>
        </DemoStage>

        {/* 21. calendar */}
        <DemoStage
          id="calendar"
          title="Calendar"
          description="Compact month calendar with Today jump, keyboard grid navigation, and disabled-date matchers (weekends blocked)."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              selected: {formatIsoDate(calendarDate)}
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-start gap-6")}>
            <Calendar
              value={calendarDate}
              onChange={setCalendarDate}
              showToday
              disabledDates={(date) => date.getDay() === 0 || date.getDay() === 6}
            />
            <div className={tw("flex flex-col gap-1.5 text-sm text-muted-foreground")}>
              <p className={tw("font-medium text-foreground")}>Weekday-only booking matcher</p>
              <p className={tw("max-w-xs text-xs leading-relaxed")}>
                Saturdays and Sundays are disabled via{" "}
                <code className={tw("font-mono text-foreground")}>disabledDates</code>. Use Arrow keys, PageUp/PageDown,
                or the Today button to navigate.
              </p>
            </div>
          </div>
        </DemoStage>

        {/* 22. date-picker */}
        <DemoStage
          id="date-picker"
          title="Date picker"
          description="Popover date selector built on the Arc calendar with directional label roll on selection."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>date: {formatIsoDate(launchDate)}</span>
          }
        >
          <div className={tw("max-w-xs")}>
            <DatePicker
              label="Target launch date"
              description="Pick a release milestone date."
              value={launchDate}
              onChange={setLaunchDate}
              showToday
            />
          </div>
        </DemoStage>

        {/* 23. date-range-picker */}
        <DemoStage
          id="date-range-picker"
          title="Date range picker"
          description="Two-month range picker with quick presets that morphs directly out of its trigger."
          controls={
            <span className={tw("font-mono text-xs text-muted-foreground")}>
              {sprintRange ? `${formatIsoDate(sprintRange.start)} → ${formatIsoDate(sprintRange.end)}` : "No range"}
            </span>
          }
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <DateRangePicker label="Reporting window" value={sprintRange} onChange={setSprintRange} weekStartsOn={1} />
          </div>
        </DemoStage>

        {/* 24. time-picker */}
        <DemoStage
          id="time-picker"
          title="Time picker"
          description="Structured time selector with rolling value transition, keyboard navigation, and 12h/24h formatting."
          controls={
            <Button size="sm" variant="ghost" onClick={() => setTimeFormat((f) => (f === "12h" ? "24h" : "12h"))}>
              Format: {timeFormat}
            </Button>
          }
        >
          <div className={tw("flex flex-wrap items-end gap-4")}>
            <div className={tw("w-60")}>
              <TimePicker
                label="Daily standup"
                description="15-minute intervals."
                value={standupTime}
                onChange={setStandupTime}
                minuteStep={15}
                format={timeFormat}
              />
            </div>
            <span className={tw("pb-2 font-mono text-xs text-muted-foreground")}>24h value: {standupTime}</span>
          </div>
        </DemoStage>
      </div>
    </div>
  );
}
