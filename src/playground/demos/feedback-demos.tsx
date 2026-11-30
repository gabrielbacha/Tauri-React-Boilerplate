import { Bell, Cookie, Play, RotateCcw, Shuffle, Sparkles } from "lucide-react";
import { useRef, useState } from "react";

import { Alert } from "@/components/arc/alert/alert";
import { AnnouncementBar } from "@/components/arc/announcement-bar/announcement-bar";
import type { Announcement } from "@/components/arc/announcement-bar/announcement-bar";
import { Avatar } from "@/components/arc/avatar/avatar";
import { Badge } from "@/components/arc/badge/badge";
import { Button } from "@/components/arc/button/button";
import { CookieConsent } from "@/components/arc/cookie-consent/cookie-consent";
import type { CookieConsentHandle, CookieConsentValue } from "@/components/arc/cookie-consent/cookie-consent";
import { Countdown } from "@/components/arc/countdown/countdown";
import { InViewTitle } from "@/components/arc/in-view-title/in-view-title";
import type { InViewTitleVariant } from "@/components/arc/in-view-title/in-view-title";
import { OnboardingChecklist } from "@/components/arc/onboarding-checklist/onboarding-checklist";
import type { OnboardingStep } from "@/components/arc/onboarding-checklist/onboarding-checklist";
import { Progress } from "@/components/arc/progress/progress";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Skeleton } from "@/components/arc/skeleton/skeleton";
import { SlotText } from "@/components/arc/slot-text/slot-text";
import { Stepper } from "@/components/arc/stepper/stepper";
import type { StepperOrientation, StepperStep } from "@/components/arc/stepper/stepper";
import { TextMorph } from "@/components/arc/text-morph/text-morph";
import { TextReveal } from "@/components/arc/text-reveal/text-reveal";
import { TextShimmer } from "@/components/arc/text-shimmer/text-shimmer";
import { ToastStack, ToastStackProvider, useToastStack } from "@/components/arc/toast-stack/toast-stack";
import Toast from "@/components/arc/toast/toast";
import { UsageMeter } from "@/components/arc/usage-meter/usage-meter";
import type { UsageMeterSegment } from "@/components/arc/usage-meter/usage-meter";
import { WaveText } from "@/components/arc/wave-text/wave-text";
import type { WaveTextHandle, WaveTextVariant } from "@/components/arc/wave-text/wave-text";

import { DemoStage } from "../DemoStage";
import { media } from "../media";
import { tw } from "../tw";

type UsageScenario = "normal" | "warning" | "over";

const USAGE_SCENARIOS: Record<UsageScenario, UsageMeterSegment[]> = {
  normal: [
    { id: "media", label: "Media", value: 24.5 },
    { id: "db", label: "Database", value: 18.2 },
    { id: "backups", label: "Backups", value: 11.4 },
    { id: "logs", label: "Logs", value: 4.1 },
  ],
  warning: [
    { id: "media", label: "Media", value: 42.0 },
    { id: "db", label: "Database", value: 26.5 },
    { id: "backups", label: "Backups", value: 16.8 },
    { id: "logs", label: "Logs", value: 7.2 },
  ],
  over: [
    { id: "media", label: "Media", value: 52.0 },
    { id: "db", label: "Database", value: 31.4 },
    { id: "backups", label: "Backups", value: 18.0 },
    { id: "logs", label: "Logs", value: 7.8 },
  ],
};

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "workspace",
    title: "Create your workspace",
    description: "Name your organization and pick a default accent.",
  },
  {
    id: "cli",
    title: "Install first registry component",
    description: "Run pnpm dlx shadcn@latest add @uiarc/button.",
    actionLabel: "Verify install",
    onAction: async () => {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 450);
      });
    },
  },
  {
    id: "invite",
    title: "Invite a collaborator",
    description: "Share preview links with your design and engineering team.",
    actionLabel: "Send invite",
    onAction: async () => {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 450);
      });
    },
  },
  {
    id: "deploy",
    title: "Publish production preview",
    description: "Verify dark mode and reduced-motion tokens before shipping.",
  },
];

const ANNOUNCEMENT_MESSAGES: Announcement[] = [
  {
    id: "release-24",
    message: "Arc UI v2.4 is out — 122 free components and 22 free blocks ready for Tailwind v4.",
    action: { label: "View changelog" },
  },
  {
    id: "charts-pack",
    message: "New charts: Treemap drill-down, Ridgeline densities, Waffle grids, and Slope comparisons.",
    action: { label: "Explore charts" },
  },
  {
    id: "keyboard-nav",
    message: "Press ⌘K anywhere in the playground to jump straight to any component demo.",
  },
];

const MORPH_PHRASES = ["Deploy faster", "Ship with craft", "Design in motion", "Built for teams"];

const SLOT_NUMBERS = [12_480, 48_920, 104_250, 9_840];
const SLOT_LABELS = ["READY", "BUILD", "TESTS", "LIVE!"];

const DEFAULT_COUNTDOWN_TARGET = "2027-01-01T00:00:00Z";

function ToastStackDemoInner() {
  const { toast, update, dismiss, count } = useToastStack();
  const [position, setPosition] = useState<"bottom-right" | "bottom-center" | "bottom-left">("bottom-right");

  const triggerAsyncToast = () => {
    const id = toast({
      type: "loading",
      title: "Publishing release bundle...",
      description: "Uploading assets to edge nodes.",
    });
    window.setTimeout(() => {
      update(id, {
        type: "success",
        title: "Release v2.4.0 live",
        description: "Propagated to all 3 regions.",
      });
    }, 1400);
  };

  const triggerUndoToast = () => {
    toast({
      type: "info",
      title: "Archived 3 drafts",
      description: "Moved to trash folder.",
      action: {
        label: "Undo",
        onClick: (id) => {
          update(id, {
            type: "success",
            title: "Drafts restored",
            description: "Returned to your workspace.",
            action: undefined,
          });
        },
      },
    });
  };

  return (
    <div className={tw("flex flex-col gap-4")}>
      <div className={tw("flex flex-wrap items-center justify-between gap-2")}>
        <div className={tw("flex flex-wrap items-center gap-2")}>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              toast({
                type: "success",
                title: "Changes saved",
                description: "Token configuration synced.",
              })
            }
          >
            Success
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              toast({
                type: "warning",
                title: "Approaching quota",
                description: "90% of monthly edge bandwidth used.",
              })
            }
          >
            Warning
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              toast({
                type: "error",
                title: "Webhook failed",
                description: "Endpoint returned HTTP 502.",
              })
            }
          >
            Error
          </Button>
          <Button variant="secondary" size="sm" onClick={triggerAsyncToast}>
            Loading → Success
          </Button>
          <Button variant="secondary" size="sm" onClick={triggerUndoToast}>
            With Undo action
          </Button>
          <Button variant="ghost" size="sm" onClick={() => dismiss()} disabled={count === 0}>
            Dismiss all ({count})
          </Button>
        </div>

        <SegmentedControl
          label="Toast stack position"
          value={position}
          onValueChange={(next) => {
            if (next === "bottom-right" || next === "bottom-center" || next === "bottom-left") {
              setPosition(next);
            }
          }}
          options={[
            { value: "bottom-left", label: "Left" },
            { value: "bottom-center", label: "Center" },
            { value: "bottom-right", label: "Right" },
          ]}
        />
      </div>

      <div
        className={tw(
          "relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-card/60 p-6",
        )}
      >
        <div className={tw("flex flex-col items-center gap-1.5 text-center text-xs text-muted-foreground")}>
          <Bell className={tw("size-5 opacity-60")} aria-hidden="true" />
          <span>Contained toast preview stage — trigger multiple notifications and hover the stack to fan out.</span>
        </div>
        <ToastStack contained position={position} visibleToasts={3} hotkey={false} />
      </div>
    </div>
  );
}

export function FeedbackDemos() {
  // Alert state
  const [openAlerts, setOpenAlerts] = useState({
    info: true,
    success: true,
    warning: true,
    danger: true,
  });

  // Standalone Toast state
  const [toastOpen, setToastOpen] = useState(true);
  const [toastVerbose, setToastVerbose] = useState(false);

  // Progress state
  const [progressValue, setProgressValue] = useState(64);

  // Skeleton state
  const [skeletonLoading, setSkeletonLoading] = useState(true);

  // UsageMeter state
  const [usageScenario, setUsageScenario] = useState<UsageScenario>("normal");

  // OnboardingChecklist reset key
  const [checklistKey, setChecklistKey] = useState(0);

  // Stepper state
  const [stepperCurrent, setStepperCurrent] = useState(1);
  const [stepperHasError, setStepperHasError] = useState(false);
  const [stepperOrientation, setStepperOrientation] = useState<StepperOrientation>("horizontal");

  // Countdown state
  const [countdownTarget, setCountdownTarget] = useState<string | number>(DEFAULT_COUNTDOWN_TARGET);
  const [countdownVariant, setCountdownVariant] = useState<"large" | "compact">("large");
  const [countdownKey, setCountdownKey] = useState(0);

  // CookieConsent state — NOT mounted on initial load so it never obstructs viewport!
  const [cookieMounted, setCookieMounted] = useState(false);
  const [cookieStrategy, setCookieStrategy] = useState<"absolute" | "fixed">("absolute");
  const [cookieSaved, setCookieSaved] = useState<CookieConsentValue | null>(null);
  const cookieRef = useRef<CookieConsentHandle>(null);

  // AnnouncementBar state
  const [announcementOpen, setAnnouncementOpen] = useState(true);
  const [announcementTone, setAnnouncementTone] = useState<"neutral" | "inverted">("neutral");
  const [lastAnnouncementAction, setLastAnnouncementAction] = useState<string | null>(null);

  // TextReveal replay key
  const [revealKey, setRevealKey] = useState(0);

  // InViewTitle state
  const [titleVariant, setTitleVariant] = useState<InViewTitleVariant>("blur");
  const [titleReplayKey, setTitleReplayKey] = useState(0);

  // TextMorph state
  const [morphIndex, setMorphIndex] = useState(0);

  // TextShimmer state
  const [shimmerActive, setShimmerActive] = useState(true);
  const [shimmerSpeed, setShimmerSpeed] = useState("1.8");

  // WaveText state
  const [waveVariant, setWaveVariant] = useState<WaveTextVariant>("wave");
  const waveRef = useRef<WaveTextHandle>(null);

  // SlotText state
  const [slotNumIndex, setSlotNumIndex] = useState(0);
  const [slotLabelIndex, setSlotLabelIndex] = useState(0);

  const stepperSteps: StepperStep[] = [
    { id: "account", label: "Account", description: "Workspace created" },
    {
      id: "billing",
      label: "Billing",
      description: "Verify payment method",
      error: stepperHasError ? "Card verification timed out — retry to continue." : undefined,
    },
    { id: "domain", label: "Custom domain", description: "Point DNS records" },
    { id: "launch", label: "Go live", description: "Promote build to edge" },
  ];

  const anyAlertDismissed = !openAlerts.info || !openAlerts.success || !openAlerts.warning || !openAlerts.danger;

  return (
    <div className={tw("flex flex-col gap-6")}>
      <DemoStage
        id="alert"
        title="Alert"
        description="Persistent inline status banners across four tones with animated collapse on dismiss."
        controls={
          <Button
            variant="secondary"
            size="sm"
            disabled={!anyAlertDismissed}
            onClick={() => setOpenAlerts({ info: true, success: true, warning: true, danger: true })}
          >
            <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
            Reset alerts
          </Button>
        }
      >
        <div className={tw("flex flex-col gap-3")}>
          <Alert
            tone="info"
            title="Scheduled maintenance window"
            open={openAlerts.info}
            onDismiss={() => setOpenAlerts((prev) => ({ ...prev, info: false }))}
          >
            EU-West read replicas will refresh between 02:00 and 02:10 UTC with zero write downtime.
          </Alert>
          <Alert
            tone="success"
            title="Domain verified"
            open={openAlerts.success}
            onDismiss={() => setOpenAlerts((prev) => ({ ...prev, success: false }))}
          >
            TLS certificates are active for playground.arcui.dev.
          </Alert>
          <Alert
            tone="warning"
            title="API token expiring in 4 days"
            open={openAlerts.warning}
            onDismiss={() => setOpenAlerts((prev) => ({ ...prev, warning: false }))}
          >
            Rotate your CI deployment key before Dec 1 to avoid interrupted builds.
          </Alert>
          <Alert
            tone="danger"
            title="Webhook delivery paused"
            open={openAlerts.danger}
            onDismiss={() => setOpenAlerts((prev) => ({ ...prev, danger: false }))}
          >
            Five consecutive attempts returned HTTP 503. Check your endpoint health and resume.
          </Alert>
        </div>
      </DemoStage>

      <DemoStage
        id="toast"
        title="Toast"
        description="Standalone confirmation banner with swipe-to-dismiss and height-morphing message updates."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setToastOpen(true);
              }}
            >
              Show toast
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setToastOpen(true);
                setToastVerbose((prev) => !prev);
              }}
            >
              Morph message
            </Button>
          </div>
        }
      >
        <div className={tw("flex min-h-24 items-center justify-center")}>
          <Toast
            open={toastOpen}
            onOpenChange={setToastOpen}
            duration={0}
            title={toastVerbose ? "Deployment promoted to 3 edge regions" : "Saved to workspace"}
            description={
              toastVerbose
                ? "iad1, fra1, and sin1 are now serving v2.4.0. Swipe horizontally or click × to dismiss."
                : "Your theme preferences have been persisted."
            }
          />
        </div>
      </DemoStage>

      <DemoStage
        id="toast-stack"
        title="Toast stack"
        description="Queued edge notifications that stack neatly, fan out on hover, and morph in place."
      >
        <ToastStackProvider duration={6000}>
          <ToastStackDemoInner />
        </ToastStackProvider>
      </DemoStage>

      <DemoStage
        id="progress"
        title="Progress"
        description="Linear progress indicator with smooth spring width transitions."
        controls={
          <div className={tw("flex flex-wrap items-center gap-1.5")}>
            {[0, 35, 64, 100].map((val) => (
              <Button key={val} variant="secondary" size="sm" onClick={() => setProgressValue(val)}>
                {val}%
              </Button>
            ))}
            <Button
              variant="primary"
              size="sm"
              onClick={() => setProgressValue((prev) => (prev >= 100 ? 15 : Math.min(100, prev + 15)))}
            >
              +15%
            </Button>
          </div>
        }
      >
        <div className={tw("max-w-xl")}>
          <Progress value={progressValue} max={100} label="Uploading design assets" showValue />
        </div>
      </DemoStage>

      <DemoStage
        id="skeleton"
        title="Skeleton"
        description="Calm shimmer placeholder that crossfades into real content once loading finishes."
        controls={
          <Button variant="secondary" size="sm" onClick={() => setSkeletonLoading((prev) => !prev)}>
            {skeletonLoading ? "Finish loading" : "Reset to skeleton"}
          </Button>
        }
      >
        <div className={tw("max-w-md rounded-xl border border-border bg-card p-5")}>
          <Skeleton avatar lines={3} loading={skeletonLoading} label="Loading profile">
            <div className={tw("flex items-start gap-3.5")}>
              <Avatar name="Emma Collins" src={media("people/emma-collins.svg")} size="lg" status="online" />
              <div className={tw("flex flex-col gap-1")}>
                <div className={tw("flex items-center gap-2")}>
                  <span className={tw("font-display text-sm font-medium text-foreground")}>Emma Collins</span>
                  <Badge tone="success" size="sm" dot>
                    Online
                  </Badge>
                </div>
                <p className={tw("text-xs leading-relaxed text-muted-foreground")}>
                  Staff Design Engineer focused on motion systems, zero-layout-shift transitions, and accessible React
                  primitives.
                </p>
              </div>
            </div>
          </Skeleton>
        </div>
      </DemoStage>

      <DemoStage
        id="usage-meter"
        title="Usage meter"
        description="Segmented quota bar showing live consumption against a plan ceiling."
        controls={
          <SegmentedControl
            label="Quota scenario"
            value={usageScenario}
            onValueChange={(next) => {
              if (next === "normal" || next === "warning" || next === "over") setUsageScenario(next);
            }}
            options={[
              { value: "normal", label: "58% used" },
              { value: "warning", label: "92% near limit" },
              { value: "over", label: "109% over" },
            ]}
          />
        }
      >
        <UsageMeter
          label="Workspace storage"
          segments={USAGE_SCENARIOS[usageScenario]}
          limit={100}
          unit="GB"
          decimals={1}
        />
      </DemoStage>

      <DemoStage
        id="onboarding-checklist"
        title="Onboarding checklist"
        description="Interactive setup checklist supporting both manual checkoff and async step actions."
        controls={
          <Button variant="secondary" size="sm" onClick={() => setChecklistKey((prev) => prev + 1)}>
            <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
            Reset checklist
          </Button>
        }
      >
        <div className={tw("max-w-xl")}>
          <OnboardingChecklist
            key={checklistKey}
            title="Get started with Arc UI"
            doneTitle="Workspace ready to ship"
            steps={ONBOARDING_STEPS}
            defaultCompleted={["workspace"]}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="stepper"
        title="Stepper"
        description="Multi-step horizontal or vertical progress indicator with clickable history and inline error morphing."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Button
              variant="secondary"
              size="sm"
              disabled={stepperCurrent <= 0}
              onClick={() => setStepperCurrent((prev) => Math.max(0, prev - 1))}
            >
              Previous
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setStepperCurrent((prev) => (prev >= stepperSteps.length ? 0 : prev + 1))}
            >
              {stepperCurrent >= stepperSteps.length ? "Restart" : "Next step"}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setStepperHasError((prev) => !prev)}>
              {stepperHasError ? "Clear error" : "Simulate error"}
            </Button>
            <SegmentedControl
              label="Stepper orientation"
              value={stepperOrientation}
              onValueChange={(next) => {
                if (next === "horizontal" || next === "vertical") setStepperOrientation(next);
              }}
              options={[
                { value: "horizontal", label: "Horizontal" },
                { value: "vertical", label: "Vertical" },
              ]}
            />
          </div>
        }
      >
        <Stepper
          steps={stepperSteps}
          current={stepperCurrent}
          orientation={stepperOrientation}
          onStepSelect={setStepperCurrent}
          label="Launch setup steps"
        />
      </DemoStage>

      <DemoStage
        id="countdown"
        title="Countdown"
        description="Rolling-digit countdown timer that morphs cleanly into a live completion state."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCountdownTarget(Date.now() + 10_500);
                setCountdownKey((prev) => prev + 1);
              }}
            >
              10s test run
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setCountdownTarget(Date.now() + 8_100_000);
                setCountdownKey((prev) => prev + 1);
              }}
            >
              2h 15m
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setCountdownTarget(DEFAULT_COUNTDOWN_TARGET);
                setCountdownKey((prev) => prev + 1);
              }}
            >
              Reset
            </Button>
            <SegmentedControl
              label="Countdown variant"
              value={countdownVariant}
              onValueChange={(next) => {
                if (next === "large" || next === "compact") setCountdownVariant(next);
              }}
              options={[
                { value: "large", label: "Large" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </div>
        }
      >
        <div className={tw("flex flex-col items-center gap-2 py-3")}>
          <Countdown
            key={countdownKey}
            target={countdownTarget}
            variant={countdownVariant}
            completeLabel="Launch is live!"
            label="Keynote launch countdown"
          />
        </div>
      </DemoStage>

      <DemoStage
        id="cookie-consent"
        title="Cookie consent"
        description="Consent bar that morphs into granular preferences and a compact reopen chip. Unmounted by default so it never blocks the viewport."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Button
              variant={cookieMounted ? "secondary" : "primary"}
              size="sm"
              onClick={() => {
                setCookieMounted((prev) => !prev);
              }}
            >
              <Cookie className={tw("size-3.5")} aria-hidden="true" />
              {cookieMounted ? "Unmount banner" : "Mount consent demo"}
            </Button>
            <SegmentedControl
              label="Consent strategy"
              value={cookieStrategy}
              onValueChange={(next) => {
                if (next === "absolute" || next === "fixed") setCookieStrategy(next);
              }}
              options={[
                { value: "absolute", label: "Contained preview" },
                { value: "fixed", label: "Fixed viewport" },
              ]}
            />
          </div>
        }
      >
        <div className={tw("flex flex-col gap-3")}>
          <div
            className={tw(
              "relative flex min-h-72 flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-card/60 p-6",
            )}
          >
            {cookieMounted ? (
              <>
                <div className={tw("mb-auto flex flex-wrap items-center gap-2")}>
                  <Button variant="secondary" size="sm" onClick={() => cookieRef.current?.openPreferences()}>
                    Open preferences
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setCookieSaved(null);
                      cookieRef.current?.reset();
                    }}
                  >
                    Reset choice
                  </Button>
                  <Badge tone="neutral" size="sm">
                    {cookieSaved
                      ? `Allowed: ${Object.entries(cookieSaved)
                          .filter(([, allowed]) => allowed)
                          .map(([key]) => key)
                          .join(", ")}`
                      : "Waiting for decision"}
                  </Badge>
                </div>
                <CookieConsent
                  ref={cookieRef}
                  strategy={cookieStrategy}
                  position="bottom"
                  value={cookieSaved}
                  onChange={(next) => setCookieSaved(next)}
                />
              </>
            ) : (
              <div className={tw("flex flex-col items-center gap-2 text-center")}>
                <Cookie className={tw("size-6 text-muted-foreground")} aria-hidden="true" />
                <p className={tw("text-sm font-medium text-foreground")}>CookieConsent is unmounted by default</p>
                <p className={tw("max-w-md text-xs text-muted-foreground")}>
                  Click &ldquo;Mount consent demo&rdquo; to preview the morphing bar, preferences dialog, and reopen
                  chip inside this frame (or switch to Fixed viewport).
                </p>
              </div>
            )}
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="announcement-bar"
        title="Announcement bar"
        description="Rotating campaign banner with playback controls, inverted tone, and smooth collapse on dismiss."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Banner tone"
              value={announcementTone}
              onValueChange={(next) => {
                if (next === "neutral" || next === "inverted") setAnnouncementTone(next);
              }}
              options={[
                { value: "neutral", label: "Neutral" },
                { value: "inverted", label: "Inverted" },
              ]}
            />
            {!announcementOpen ? (
              <Button variant="primary" size="sm" onClick={() => setAnnouncementOpen(true)}>
                Restore banner
              </Button>
            ) : null}
          </div>
        }
      >
        <div className={tw("flex flex-col gap-3")}>
          <div className={tw("overflow-hidden rounded-lg border border-border")}>
            <AnnouncementBar
              messages={ANNOUNCEMENT_MESSAGES}
              open={announcementOpen}
              onOpenChange={setAnnouncementOpen}
              tone={announcementTone}
              controls
              dismissible
              onAction={(item) => setLastAnnouncementAction(`Clicked action for "${item.id}"`)}
            />
          </div>
          {lastAnnouncementAction ? (
            <p className={tw("text-xs text-muted-foreground")}>{lastAnnouncementAction}</p>
          ) : null}
        </div>
      </DemoStage>

      <DemoStage
        id="text-reveal"
        title="Text reveal"
        description="Restrained word-by-word entrance motion for editorial statements."
        controls={
          <Button variant="secondary" size="sm" onClick={() => setRevealKey((prev) => prev + 1)}>
            <Play className={tw("size-3.5")} aria-hidden="true" />
            Replay reveal
          </Button>
        }
      >
        <div key={revealKey} className={tw("flex flex-col gap-2 py-2")}>
          <TextReveal
            as="h3"
            text="Crafted interfaces move with intent, never noise."
            className={tw("font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl")}
          />
          <TextReveal
            as="p"
            delay={0.22}
            text="Every timing curve is shared across components so state changes feel cohesive."
            className={tw("max-w-xl text-sm text-muted-foreground")}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="in-view-title"
        title="In-view title"
        description="Five scroll-triggered heading entrance styles: word, line, blur, tracking, and wipe."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Entrance style"
              value={titleVariant}
              onValueChange={(next) => {
                if (next === "word" || next === "line" || next === "blur" || next === "tracking" || next === "wipe") {
                  setTitleVariant(next);
                  setTitleReplayKey((prev) => prev + 1);
                }
              }}
              options={[
                { value: "blur", label: "Blur" },
                { value: "word", label: "Word" },
                { value: "line", label: "Line" },
                { value: "tracking", label: "Tracking" },
                { value: "wipe", label: "Wipe" },
              ]}
            />
            <Button variant="secondary" size="sm" onClick={() => setTitleReplayKey((prev) => prev + 1)}>
              <Play className={tw("size-3.5")} aria-hidden="true" />
              Replay
            </Button>
          </div>
        }
      >
        <div className={tw("py-3")}>
          <InViewTitle
            key={`${titleVariant}-${titleReplayKey}`}
            variant={titleVariant}
            as="h3"
            text="Built for speed, clarity, and tactile detail"
            lines={["Built for speed,", "clarity, and tactile detail"]}
            className={tw("font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl")}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="text-morph"
        title="Text morph"
        description="Character-by-character spring morph between changing phrases."
        controls={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setMorphIndex((prev) => (prev + 1) % MORPH_PHRASES.length)}
          >
            <Shuffle className={tw("size-3.5")} aria-hidden="true" />
            Next phrase
          </Button>
        }
      >
        <div className={tw("flex flex-col gap-4 py-2")}>
          <TextMorph
            as="h3"
            className={tw("font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl")}
          >
            {MORPH_PHRASES[morphIndex] ?? "Deploy faster"}
          </TextMorph>
          <div className={tw("flex flex-wrap gap-1.5")}>
            {MORPH_PHRASES.map((phrase, index) => (
              <Button
                key={phrase}
                variant={index === morphIndex ? "primary" : "secondary"}
                size="sm"
                onClick={() => setMorphIndex(index)}
              >
                {phrase}
              </Button>
            ))}
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="text-shimmer"
        title="Text shimmer"
        description="Subtle travelling light sweep for active reasoning, indexing, or build status copy."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Button variant="secondary" size="sm" onClick={() => setShimmerActive((prev) => !prev)}>
              {shimmerActive ? "Pause shimmer" : "Resume shimmer"}
            </Button>
            <SegmentedControl
              label="Sweep duration"
              value={shimmerSpeed}
              onValueChange={setShimmerSpeed}
              options={[
                { value: "1.1", label: "Fast" },
                { value: "1.8", label: "Default" },
                { value: "3.0", label: "Slow" },
              ]}
            />
          </div>
        }
      >
        <div className={tw("flex flex-col gap-2 py-2")}>
          <div className={tw("flex items-center gap-2")}>
            <Sparkles className={tw("size-4 text-muted-foreground")} aria-hidden="true" />
            <TextShimmer
              as="p"
              active={shimmerActive}
              duration={Number(shimmerSpeed)}
              className={tw("text-base font-medium")}
            >
              Synthesizing release notes across 144 components...
            </TextShimmer>
          </div>
        </div>
      </DemoStage>

      <DemoStage
        id="wave-text"
        title="Wave text"
        description="Springy travelling letter wave, bounce, or scatter triggered on hover or imperatively."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <SegmentedControl
              label="Wave style"
              value={waveVariant}
              onValueChange={(next) => {
                if (next === "wave" || next === "bounce" || next === "scatter") setWaveVariant(next);
              }}
              options={[
                { value: "wave", label: "Wave" },
                { value: "bounce", label: "Bounce" },
                { value: "scatter", label: "Scatter" },
              ]}
            />
            <Button variant="primary" size="sm" onClick={() => waveRef.current?.play(0)}>
              <Play className={tw("size-3.5")} aria-hidden="true" />
              Trigger wave
            </Button>
          </div>
        }
      >
        <div className={tw("py-4")}>
          <WaveText
            ref={waveRef}
            as="h3"
            variant={waveVariant}
            trigger="both"
            text="Hover across these letters or trigger a wave"
            className={tw("font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl")}
          />
        </div>
      </DemoStage>

      <DemoStage
        id="slot-text"
        title="Slot text"
        description="Staggered slot-machine spinning reels for numeric KPIs and short status words."
        controls={
          <div className={tw("flex flex-wrap items-center gap-2")}>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setSlotNumIndex((prev) => (prev + 1) % SLOT_NUMBERS.length)}
            >
              Spin numbers
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSlotLabelIndex((prev) => (prev + 1) % SLOT_LABELS.length)}
            >
              Spin status
            </Button>
          </div>
        }
      >
        <div className={tw("grid gap-4 sm:grid-cols-2")}>
          <div className={tw("flex flex-col gap-1 rounded-lg border border-border bg-card p-5")}>
            <span className={tw("text-xs text-muted-foreground")}>Monthly volume</span>
            <SlotText
              value={SLOT_NUMBERS[slotNumIndex] ?? 12_480}
              format={(val) => `$${val.toLocaleString("en-US")}`}
              spins={1}
              className={tw("font-display text-3xl font-medium tracking-tight text-foreground")}
            />
          </div>
          <div className={tw("flex flex-col gap-1 rounded-lg border border-border bg-card p-5")}>
            <span className={tw("text-xs text-muted-foreground")}>Pipeline state</span>
            <SlotText
              value={SLOT_LABELS[slotLabelIndex] ?? "READY"}
              align="start"
              spins={1}
              className={tw("font-mono text-3xl font-medium tracking-wider text-foreground")}
            />
          </div>
        </div>
      </DemoStage>
    </div>
  );
}
