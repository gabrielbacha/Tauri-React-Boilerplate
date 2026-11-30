import { Check, Copy, PanelLeft, PanelRight, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { Accordion } from "@/components/arc/accordion/accordion";
import type { AccordionItem } from "@/components/arc/accordion/accordion";
import { Badge } from "@/components/arc/badge/badge";
import { BottomSheet, BottomSheetClose } from "@/components/arc/bottom-sheet/bottom-sheet";
import { Breadcrumb } from "@/components/arc/breadcrumb/breadcrumb";
import type { BreadcrumbItem } from "@/components/arc/breadcrumb/breadcrumb";
import { Button } from "@/components/arc/button/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/arc/dialog/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "@/components/arc/drawer/drawer";
import { ExpandableCard } from "@/components/arc/expandable-card/expandable-card";
import { ExpandableText } from "@/components/arc/expandable-text/expandable-text";
import { HoverCard, HoverCardProfile } from "@/components/arc/hover-card/hover-card";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/arc/popover/popover";
import { ResizablePanel, ResizablePanels } from "@/components/arc/resizable-panels/resizable-panels";
import { ScrollArea } from "@/components/arc/scroll-area/scroll-area";
import type { ScrollAreaEdges } from "@/components/arc/scroll-area/scroll-area";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/arc/tabs/tabs";
import { Tooltip } from "@/components/arc/tooltip/tooltip";

import { DemoStage } from "../DemoStage";
import { media } from "../media";
import { tw } from "../tw";

const ACCORDION_ITEMS: AccordionItem[] = [
  {
    title: "How are motion tokens shared across components?",
    content:
      "Every interactive primitive imports the same spring curves, durations, and reduced-motion fallbacks from src/components/arc/lib/motion-tokens.ts.",
  },
  {
    title: "Does installing components lock me into a runtime package?",
    content:
      "No. Components are copied directly into your repository via the shadcn registry so you own every line of JSX, CSS module, and token.",
  },
  {
    title: "How does dark mode and accent theming work?",
    content:
      "Themes switch via data-theme and data-accent attributes on the root html element using CSS custom properties with zero flash on reload.",
  },
  {
    title: "Are overlays accessible with keyboard and screen readers?",
    content:
      "Dialogs, drawers, popovers, tabs, and tooltips build on Radix primitives with managed focus, Escape dismissal, and live announcements.",
  },
];

const FULL_BREADCRUMB_SEGMENTS = ["Workspace", "Design System", "Components", "Disclosure", "Breadcrumb"];

const RELEASE_NOTES = [
  { version: "v2.4.0", date: "Nov 27", note: "Added squarified treemap drill-down and slope rank badges." },
  { version: "v2.3.2", date: "Nov 19", note: "Improved pointer velocity handoff on swipe-dismissed drawers." },
  { version: "v2.3.0", date: "Nov 11", note: "Introduced edge-fade ScrollArea and collapsible ResizablePanels." },
  { version: "v2.2.4", date: "Nov 03", note: "Refined reduced-motion fallbacks across all animated text primitives." },
  { version: "v2.2.0", date: "Oct 24", note: "Shipped multi-series LineChart with gliding crosshair." },
  { version: "v2.1.5", date: "Oct 15", note: "Fixed Safari backdrop blur flicker during theme reveal transitions." },
  { version: "v2.1.0", date: "Oct 04", note: "Added tri-state parent selection and async children to TreeTable." },
  { version: "v2.0.0", date: "Sep 22", note: "Initial public release of the 144 free @uiarc registry items." },
];

const HORIZONTAL_CARDS = [
  { id: "c1", title: "Spring physics", tag: "Motion" },
  { id: "c2", title: "Focus trapping", tag: "A11y" },
  { id: "c3", title: "Edge fades", tag: "Scroll" },
  { id: "c4", title: "Zero layout shift", tag: "Layout" },
  { id: "c5", title: "CSS variables", tag: "Theming" },
  { id: "c6", title: "Keyboard arrows", tag: "Navigation" },
];

export function DisclosureDemos() {
  // Drawer state (closed by default)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSide, setDrawerSide] = useState<"right" | "left">("right");

  // Accordion size
  const [accordionSize, setAccordionSize] = useState<"md" | "lg">("md");

  // Dialog state (closed by default)
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogStep, setDialogStep] = useState<1 | 2>(1);

  // Popover state
  const [popoverDigest, setPopoverDigest] = useState<"daily" | "weekly" | "off">("daily");

  // Tooltip live morph state
  const [copiedTooltip, setCopiedTooltip] = useState(false);

  // Breadcrumb depth
  const [crumbDepth, setCrumbDepth] = useState(FULL_BREADCRUMB_SEGMENTS.length);

  // BottomSheet state (closed by default)
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDetent, setSheetDetent] = useState(0);

  // ResizablePanels sizes
  const [panelSizes, setPanelSizes] = useState<number[]>([24, 52, 24]);

  // ScrollArea edges
  const [scrollEdges, setScrollEdges] = useState<ScrollAreaEdges>({
    top: false,
    bottom: true,
    left: false,
    right: false,
  });

  // ExpandableText line count
  const [clampLines, setClampLines] = useState("3");

  const breadcrumbItems: BreadcrumbItem[] = FULL_BREADCRUMB_SEGMENTS.slice(0, crumbDepth).map((segment, index) => {
    const isCurrent = index === crumbDepth - 1;
    return {
      label: segment,
      onClick: isCurrent ? undefined : () => setCrumbDepth(index + 1),
    };
  });

  const handleOpenDrawer = (side: "left" | "right") => {
    setDrawerSide(side);
    setDrawerOpen(true);
  };

  return (
    <div className={tw("flex flex-col gap-6")}>
      <DemoStage
        id="drawer"
        title="Drawer"
        description="Slide-in side surface with pointer drag dismissal and spring velocity handoff."
      >
        <div className={tw("flex flex-wrap items-center gap-3")}>
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerTrigger asChild>
              <Button variant="primary" size="sm" onClick={() => handleOpenDrawer("right")}>
                <PanelRight className={tw("size-3.5")} aria-hidden="true" />
                Open right drawer
              </Button>
            </DrawerTrigger>
            <Button variant="secondary" size="sm" onClick={() => handleOpenDrawer("left")}>
              <PanelLeft className={tw("size-3.5")} aria-hidden="true" />
              Open left drawer
            </Button>

            <DrawerContent
              side={drawerSide}
              title={drawerSide === "right" ? "Deployment inspector" : "Workspace navigation"}
              description="Drag the header toward the edge or press Escape to dismiss."
            >
              <div className={tw("flex flex-col gap-4 pt-2 text-sm text-muted-foreground")}>
                <div className={tw("rounded-lg border border-border bg-muted/40 p-3.5")}>
                  <div className={tw("flex items-center justify-between")}>
                    <span className={tw("font-medium text-foreground")}>Build #2048</span>
                    <Badge tone="success" size="sm" dot>
                      Healthy
                    </Badge>
                  </div>
                  <p className={tw("mt-1.5 text-xs")}>
                    Deployed to iad1, fra1, and sin1 in 41 seconds with zero cold-start regressions.
                  </p>
                </div>
                <div className={tw("flex items-center justify-between gap-2")}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDrawerSide((prev) => (prev === "right" ? "left" : "right"))}
                  >
                    Switch to {drawerSide === "right" ? "left" : "right"}
                  </Button>
                  <DrawerClose asChild>
                    <Button variant="primary" size="sm">
                      Done
                    </Button>
                  </DrawerClose>
                </div>
              </div>
            </DrawerContent>
          </Drawer>
        </div>
      </DemoStage>

      <DemoStage
        id="accordion"
        title="Accordion"
        description="Expandable stacked sections with spring height transitions."
        controls={
          <SegmentedControl
            label="Accordion size"
            value={accordionSize}
            onValueChange={(next) => {
              if (next === "md" || next === "lg") setAccordionSize(next);
            }}
            options={[
              { value: "md", label: "Compact (md)" },
              { value: "lg", label: "FAQ (lg)" },
            ]}
          />
        }
      >
        <Accordion items={ACCORDION_ITEMS} defaultOpen={0} size={accordionSize} />
      </DemoStage>

      <DemoStage
        id="dialog"
        title="Dialog"
        description="Focused modal with spring entrance and in-place morphing header copy."
      >
        <Dialog
          open={dialogOpen}
          onOpenChange={(next) => {
            setDialogOpen(next);
            if (!next) setDialogStep(1);
          }}
        >
          <DialogTrigger asChild>
            <Button variant="primary" size="sm">
              Open release dialog
            </Button>
          </DialogTrigger>
          <DialogContent
            title={dialogStep === 1 ? "Review release v2.4.0" : "Publish to production?"}
            description={
              dialogStep === 1
                ? "Verify the changelog summary before promoting this build."
                : "All 3 edge regions will roll over within 45 seconds."
            }
          >
            <div className={tw("flex flex-col gap-4 pt-2")}>
              {dialogStep === 1 ? (
                <div
                  className={tw(
                    "rounded-lg border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground",
                  )}
                >
                  Includes 144 free registry components, updated Tailwind v4 tokens, and full reduced-motion support.
                </div>
              ) : (
                <div
                  className={tw(
                    "rounded-lg border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground",
                  )}
                >
                  Automatic rollback remains armed for 24 hours if error rates exceed 0.5%.
                </div>
              )}
              <div className={tw("flex items-center justify-end gap-2")}>
                {dialogStep === 1 ? (
                  <>
                    <DialogClose asChild>
                      <Button variant="ghost" size="sm">
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button variant="primary" size="sm" onClick={() => setDialogStep(2)}>
                      Continue
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="secondary" size="sm" onClick={() => setDialogStep(1)}>
                      Back
                    </Button>
                    <DialogClose asChild>
                      <Button variant="primary" size="sm">
                        Publish now
                      </Button>
                    </DialogClose>
                  </>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </DemoStage>

      <DemoStage
        id="popover"
        title="Popover"
        description="Anchored contextual surface for quick settings and compact controls."
      >
        <div className={tw("flex flex-wrap items-center gap-3")}>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="secondary" size="sm">
                <SlidersHorizontal className={tw("size-3.5")} aria-hidden="true" />
                Digest preferences
              </Button>
            </PopoverTrigger>
            <PopoverContent className={tw("w-72")}>
              <div className={tw("flex flex-col gap-3")}>
                <div>
                  <p className={tw("text-sm font-medium text-foreground")}>Activity digest</p>
                  <p className={tw("text-xs text-muted-foreground")}>Choose how often summary emails arrive.</p>
                </div>
                <SegmentedControl
                  label="Digest cadence"
                  value={popoverDigest}
                  onValueChange={(next) => {
                    if (next === "daily" || next === "weekly" || next === "off") setPopoverDigest(next);
                  }}
                  options={[
                    { value: "daily", label: "Daily" },
                    { value: "weekly", label: "Weekly" },
                    { value: "off", label: "Off" },
                  ]}
                  fullWidth
                />
                <div className={tw("flex justify-end")}>
                  <PopoverClose asChild>
                    <Button variant="primary" size="sm">
                      Save
                    </Button>
                  </PopoverClose>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Badge tone="neutral" size="sm">
            Current cadence: {popoverDigest}
          </Badge>
        </div>
      </DemoStage>

      <DemoStage
        id="tooltip"
        title="Tooltip"
        description="Shared-warmth tooltips across all four sides plus live width-morphing copy on state change."
      >
        <div className={tw("flex flex-wrap items-center gap-3")}>
          <Tooltip content="Appears above the trigger" side="top">
            <Button variant="secondary" size="sm">
              Top
            </Button>
          </Tooltip>
          <Tooltip content="Appears to the right" side="right">
            <Button variant="secondary" size="sm">
              Right
            </Button>
          </Tooltip>
          <Tooltip content="Appears underneath" side="bottom">
            <Button variant="secondary" size="sm">
              Bottom
            </Button>
          </Tooltip>
          <Tooltip content="Appears to the left" side="left">
            <Button variant="secondary" size="sm">
              Left
            </Button>
          </Tooltip>
          <Tooltip content={copiedTooltip ? "Copied to clipboard!" : "Click to copy share link"} side="top">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCopiedTooltip(true);
                window.setTimeout(() => setCopiedTooltip(false), 1800);
              }}
            >
              {copiedTooltip ? (
                <Check className={tw("size-3.5")} aria-hidden="true" />
              ) : (
                <Copy className={tw("size-3.5")} aria-hidden="true" />
              )}
              {copiedTooltip ? "Copied" : "Copy link"}
            </Button>
          </Tooltip>
        </div>
      </DemoStage>

      <DemoStage
        id="tabs"
        title="Tabs"
        description="Gliding active tab pill paired with directional, height-morphing content panels."
      >
        <Tabs defaultValue="overview">
          <TabsList aria-label="Project sections">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
            <TabsTrigger value="audit">Audit log</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <div className={tw("rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground")}>
              Arc UI Lab runs Next.js 16 with Tailwind v4 and Motion 14. Switching tabs glides the indicator and springs
              the container height smoothly to fit the incoming panel.
            </div>
          </TabsContent>
          <TabsContent value="metrics">
            <div className={tw("grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-3")}>
              <div>
                <p className={tw("text-xs text-muted-foreground")}>First load JS</p>
                <p className={tw("font-mono text-lg font-medium text-foreground")}>88 KB</p>
              </div>
              <div>
                <p className={tw("text-xs text-muted-foreground")}>p95 render</p>
                <p className={tw("font-mono text-lg font-medium text-foreground")}>14 ms</p>
              </div>
              <div>
                <p className={tw("text-xs text-muted-foreground")}>Lighthouse a11y</p>
                <p className={tw("font-mono text-lg font-medium text-foreground")}>100</p>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="team">
            <div
              className={tw(
                "flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground",
              )}
            >
              <p className={tw("font-medium text-foreground")}>Core maintainers</p>
              <p>Emma Collins — Motion &amp; interaction architecture</p>
              <p>Marcus Johnson — Data visualization &amp; SVG geometry</p>
              <p>Olivia Bennett — Accessibility &amp; design tokens</p>
            </div>
          </TabsContent>
          <TabsContent value="audit">
            <div
              className={tw(
                "flex flex-col gap-1.5 rounded-lg border border-border bg-card p-4 font-mono text-xs text-muted-foreground",
              )}
            >
              <p>16:04 UTC — Emma published v2.4.0 to registry</p>
              <p>15:41 UTC — CI verified 144 components with zero type errors</p>
            </div>
          </TabsContent>
        </Tabs>
      </DemoStage>

      <DemoStage
        id="expandable-card"
        title="Expandable card"
        description="Dense summary card that grows smoothly in place to reveal deeper details."
      >
        <div className={tw("flex justify-center")}>
          <ExpandableCard
            title="Q4 Design System Readiness"
            description="63 data, chart, disclosure, and feedback primitives verified."
            width={360}
            expandedWidth={540}
          >
            <div className={tw("flex flex-col gap-3 pt-2 text-sm text-muted-foreground")}>
              <p>
                All interactive components support keyboard navigation, focus restoration, and reduced-motion fallbacks
                out of the box.
              </p>
              <div className={tw("grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-3 text-center")}>
                <div>
                  <p className={tw("font-mono text-sm font-medium text-foreground")}>122</p>
                  <p className={tw("text-[11px]")}>Components</p>
                </div>
                <div>
                  <p className={tw("font-mono text-sm font-medium text-foreground")}>22</p>
                  <p className={tw("text-[11px]")}>Blocks</p>
                </div>
                <div>
                  <p className={tw("font-mono text-sm font-medium text-foreground")}>8</p>
                  <p className={tw("text-[11px]")}>Accents</p>
                </div>
              </div>
            </div>
          </ExpandableCard>
        </div>
      </DemoStage>

      <DemoStage
        id="breadcrumb"
        title="Breadcrumb"
        description="Hierarchical navigation trail with clickable ancestor levels and narrow-screen truncation."
        controls={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCrumbDepth(FULL_BREADCRUMB_SEGMENTS.length)}
            disabled={crumbDepth === FULL_BREADCRUMB_SEGMENTS.length}
          >
            <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
            Reset path
          </Button>
        }
      >
        <div className={tw("flex flex-col gap-3")}>
          <Breadcrumb items={breadcrumbItems} ariaLabel="Component path" />
          <p className={tw("text-xs text-muted-foreground")}>
            Click any parent crumb to trim the path (currently at level {crumbDepth} of{" "}
            {FULL_BREADCRUMB_SEGMENTS.length}).
          </p>
        </div>
      </DemoStage>

      <DemoStage
        id="bottom-sheet"
        title="Bottom sheet"
        description="Draggable bottom sheet with peek and full snap detents."
      >
        <div className={tw("flex flex-wrap items-center gap-3")}>
          <BottomSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            detents={[0.38, 0.72]}
            initialDetent={0}
            onDetentChange={setSheetDetent}
            title="Share playground link"
            description="Drag the handle up to expand to full height or swipe down to close."
            trigger={
              <Button variant="primary" size="sm">
                Open bottom sheet
              </Button>
            }
          >
            <div className={tw("flex flex-col gap-4 pt-2 text-sm text-muted-foreground")}>
              <div
                className={tw("flex items-center justify-between rounded-lg border border-border bg-muted/40 p-3.5")}
              >
                <span>Active snap detent</span>
                <Badge tone="info" size="sm">
                  {sheetDetent === 0 ? "Peek (38%)" : "Expanded (72%)"}
                </Badge>
              </div>
              <p>
                Visitors can inspect live components, toggle accents, and copy any CLI install command directly from the
                stage header.
              </p>
              <div className={tw("flex justify-end")}>
                <BottomSheetClose asChild>
                  <Button variant="primary" size="sm">
                    Close sheet
                  </Button>
                </BottomSheetClose>
              </div>
            </div>
          </BottomSheet>
          <span className={tw("text-xs text-muted-foreground")}>Closed by default so the viewport stays clear.</span>
        </div>
      </DemoStage>

      <DemoStage
        id="hover-card"
        title="Hover card"
        description="Rich profile preview revealed smoothly on hover or keyboard focus."
      >
        <p className={tw("text-sm leading-relaxed text-muted-foreground")}>
          Design tokens were finalized by{" "}
          <HoverCard
            content={
              <HoverCardProfile
                name="Emma Collins"
                role="Staff Design Engineer · Core UI"
                avatar={media("people/emma-collins.svg")}
                bio="Maintains motion tokens, spring curves, and accessible disclosure primitives."
                stats={[
                  { label: "Components", value: 64 },
                  { label: "Commits", value: "1.4K" },
                ]}
                meta="Copenhagen · CET"
              />
            }
          >
            <button
              type="button"
              className={tw(
                "rounded px-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground",
              )}
            >
              @Emma Collins
            </button>
          </HoverCard>{" "}
          with chart geometry reviewed by{" "}
          <HoverCard
            content={
              <HoverCardProfile
                name="Marcus Johnson"
                role="Principal Visualization Engineer"
                avatar={media("people/marcus-johnson.svg")}
                bio="Focuses on responsive SVG layouts, kernel density curves, and scrubbing telemetry."
                stats={[
                  { label: "Charts", value: 13 },
                  { label: "Reviews", value: 312 },
                ]}
                meta="London · GMT"
              />
            }
          >
            <button
              type="button"
              className={tw(
                "rounded px-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground",
              )}
            >
              @Marcus Johnson
            </button>
          </HoverCard>
          . Hover or focus either mention to inspect their card.
        </p>
      </DemoStage>

      <DemoStage
        id="resizable-panels"
        title="Resizable panels"
        description="Draggable split panes with minimum resistance and edge-snap collapsibility."
        controls={
          <span className={tw("font-mono text-xs text-muted-foreground")}>
            {panelSizes.map((size) => `${Math.round(size)}%`).join(" / ")}
          </span>
        }
      >
        <div className={tw("h-56 overflow-hidden rounded-lg border border-border bg-card")}>
          <ResizablePanels label="Workspace panes" onLayoutChange={setPanelSizes} className={tw("h-full")}>
            <ResizablePanel id="explorer" label="Explorer" defaultSize={24} minSize={110} collapsible>
              <div className={tw("flex h-full flex-col gap-1.5 p-3 text-xs")}>
                <span className={tw("font-medium text-foreground")}>Explorer</span>
                <span className={tw("text-muted-foreground")}>Drag past min width to collapse</span>
                <ul className={tw("mt-1 space-y-1 font-mono text-[11px] text-muted-foreground")}>
                  <li>data-demos.tsx</li>
                  <li>charts-demos.tsx</li>
                  <li>disclosure-demos.tsx</li>
                </ul>
              </div>
            </ResizablePanel>
            <ResizablePanel id="editor" label="Editor" defaultSize={52} minSize={180}>
              <div className={tw("flex h-full flex-col justify-between p-4")}>
                <div>
                  <span className={tw("text-xs font-medium text-foreground")}>Main editor</span>
                  <p className={tw("mt-1 text-xs leading-relaxed text-muted-foreground")}>
                    Drag either divider handle with the pointer or focus the separator and use arrow keys to rebalance
                    pane widths.
                  </p>
                </div>
                <Badge tone="neutral" size="sm" className={tw("w-fit")}>
                  Active canvas
                </Badge>
              </div>
            </ResizablePanel>
            <ResizablePanel id="inspector" label="Inspector" defaultSize={24} minSize={110} collapsible>
              <div className={tw("flex h-full flex-col gap-1.5 p-3 text-xs")}>
                <span className={tw("font-medium text-foreground")}>Inspector</span>
                <p className={tw("text-muted-foreground")}>Token overrides, bounding box, and spring config.</p>
              </div>
            </ResizablePanel>
          </ResizablePanels>
        </div>
      </DemoStage>

      <DemoStage
        id="scroll-area"
        title="Scroll area"
        description="Overlay scrollbars with automatic edge fades on vertical lists and wheel-friendly horizontal strips."
        controls={
          <div className={tw("flex items-center gap-1.5")}>
            <Badge tone={scrollEdges.top ? "info" : "neutral"} size="sm">
              Top fade: {scrollEdges.top ? "on" : "off"}
            </Badge>
            <Badge tone={scrollEdges.bottom ? "info" : "neutral"} size="sm">
              Bottom fade: {scrollEdges.bottom ? "on" : "off"}
            </Badge>
          </div>
        }
      >
        <div className={tw("grid gap-5 md:grid-cols-2")}>
          <div className={tw("rounded-lg border border-border bg-card p-3")}>
            <ScrollArea maxHeight={210} fade={28} label="Release history" onEdgeChange={setScrollEdges}>
              <div className={tw("flex flex-col divide-y divide-border pr-2")}>
                {RELEASE_NOTES.map((item) => (
                  <div key={item.version} className={tw("flex flex-col gap-1 py-2.5")}>
                    <div className={tw("flex items-center justify-between text-xs")}>
                      <span className={tw("font-mono font-medium text-foreground")}>{item.version}</span>
                      <span className={tw("text-muted-foreground")}>{item.date}</span>
                    </div>
                    <p className={tw("text-xs text-muted-foreground")}>{item.note}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div className={tw("flex flex-col justify-center rounded-lg border border-border bg-card p-3")}>
            <p className={tw("mb-2 text-xs font-medium text-muted-foreground")}>
              Horizontal scroll strip (wheel enabled)
            </p>
            <ScrollArea orientation="horizontal" fade={24} label="Feature tags" snap="x proximity">
              <div className={tw("flex gap-3 pb-2")}>
                {HORIZONTAL_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className={tw(
                      "flex w-44 shrink-0 snap-start flex-col gap-1.5 rounded-lg border border-border bg-background p-3.5",
                    )}
                  >
                    <Badge tone="neutral" size="sm" className={tw("w-fit")}>
                      {card.tag}
                    </Badge>
                    <span className={tw("text-sm font-medium text-foreground")}>{card.title}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="expandable-text"
        title="Expandable text"
        description="Line-clamped prose with a soft bottom fade that glides smoothly open and closed."
        controls={
          <SegmentedControl
            label="Collapsed lines"
            value={clampLines}
            onValueChange={setClampLines}
            options={[
              { value: "2", label: "2 lines" },
              { value: "3", label: "3 lines" },
              { value: "4", label: "4 lines" },
            ]}
          />
        }
      >
        <div className={tw("max-w-2xl text-sm leading-relaxed text-muted-foreground")}>
          <ExpandableText lines={Number(clampLines)} moreLabel="Read full note" lessLabel="Show less">
            <p>
              Interfaces feel calmer when disclosure controls preserve spatial context instead of jumping abruptly. By
              measuring the natural height before expanding and springing smoothly into place, readers never lose the
              line they were scanning.
            </p>
            <p className={tw("mt-3")}>
              Screen readers always keep access to the full text while visually clamped, and reduced-motion preferences
              automatically settle immediately without animation delay.
            </p>
          </ExpandableText>
        </div>
      </DemoStage>
    </div>
  );
}
