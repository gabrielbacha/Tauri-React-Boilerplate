import {
  Archive,
  Bell,
  Bookmark,
  Check,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Flame,
  FolderPlus,
  Heart,
  Layers,
  Laugh,
  Link2,
  Mail,
  MailOpen,
  MoreHorizontal,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  Settings,
  Share2,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { useState } from "react";

import { ActionButton } from "@/components/arc/action-button/action-button";
import { ActionSwap } from "@/components/arc/action-swap/action-swap";
import type { ActionSwapState } from "@/components/arc/action-swap/action-swap";
import { Badge } from "@/components/arc/badge/badge";
import { ButtonGroup } from "@/components/arc/button-group/button-group";
import type { ButtonGroupItem, ButtonGroupMenu } from "@/components/arc/button-group/button-group";
import { Button } from "@/components/arc/button/button";
import { ConfirmMorph } from "@/components/arc/confirm-morph/confirm-morph";
import type { ConfirmMorphState } from "@/components/arc/confirm-morph/confirm-morph";
import { ContextMenu } from "@/components/arc/context-menu/context-menu";
import type { ContextMenuItem } from "@/components/arc/context-menu/context-menu";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { DropdownMenu } from "@/components/arc/dropdown-menu/dropdown-menu";
import type { DropdownItem } from "@/components/arc/dropdown-menu/dropdown-menu";
import { ExpandingButtonGroup } from "@/components/arc/expanding-button-group/expanding-button-group";
import type { ExpandingButtonGroupItem } from "@/components/arc/expanding-button-group/expanding-button-group";
import { FloatingButtonGroup } from "@/components/arc/floating-button-group/floating-button-group";
import type { FloatingButtonGroupItem } from "@/components/arc/floating-button-group/floating-button-group";
import { HoldToConfirm } from "@/components/arc/hold-to-confirm/hold-to-confirm";
import { IconMorph } from "@/components/arc/icon-morph/icon-morph";
import type { IconMorphName } from "@/components/arc/icon-morph/icon-morph";
import { Reactions } from "@/components/arc/reactions/reactions";
import type { Reaction, ReactionOption } from "@/components/arc/reactions/reactions";
import { SplitButton } from "@/components/arc/split-button/split-button";
import type { SplitButtonAction } from "@/components/arc/split-button/split-button";
import { SwipeActions, SwipeActionsRow } from "@/components/arc/swipe-actions/swipe-actions";
import { ThemeSwitch } from "@/components/arc/theme-switch/theme-switch";
import { UserMenu } from "@/components/arc/user-menu/user-menu";
import type { ThemePreference, UserMenuItem, UserStatus } from "@/components/arc/user-menu/user-menu";

import { getItemsByCategory } from "../catalog";
import { DemoStage } from "../DemoStage";
import { media } from "../media";
import { useArcTheme } from "../theme";
import { tw } from "../tw";

const ACTION_ITEMS = getItemsByCategory("actions");

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

interface InboxMessage {
  id: string;
  sender: string;
  avatar: string;
  subject: string;
  preview: string;
  time: string;
  unread: boolean;
  pinned: boolean;
}

const INITIAL_MESSAGES: InboxMessage[] = [
  {
    id: "m1",
    sender: "Olivia Bennett",
    avatar: media("people/olivia-bennett.svg"),
    subject: "Design tokens v2.4 ready for review",
    preview: "Updated focus rings and dark mode contrast across all 144 free primitives.",
    time: "2m",
    unread: true,
    pinned: false,
  },
  {
    id: "m2",
    sender: "Marcus Johnson",
    avatar: media("people/marcus-johnson.svg"),
    subject: "Q4 release checklist sign-off",
    preview: "Staging build passed every Playwright interaction test. Ready to ship.",
    time: "18m",
    unread: true,
    pinned: true,
  },
  {
    id: "m3",
    sender: "Chloe Nguyen",
    avatar: media("people/chloe-nguyen.svg"),
    subject: "New SVG avatars uploaded",
    preview: "Added 16 portrait illustrations under public/media/people for the lab.",
    time: "1h",
    unread: false,
    pinned: false,
  },
  {
    id: "m4",
    sender: "Mateo Alvarez",
    avatar: media("people/mateo-alvarez.svg"),
    subject: "Motion curve feedback",
    preview: "The spring settle on HoldToConfirm and ConfirmMorph feels super crisp.",
    time: "3h",
    unread: false,
    pinned: false,
  },
];

const REACTION_OPTIONS: ReactionOption[] = [
  { id: "thumbs", label: "Like", icon: ThumbsUp },
  { id: "heart", label: "Love", icon: Heart },
  { id: "flame", label: "Fire", icon: Flame },
  { id: "sparkles", label: "Celebrate", icon: Sparkles },
  { id: "rocket", label: "Ship it", icon: Rocket },
  { id: "laugh", label: "Haha", icon: Laugh },
];

const ICON_MORPH_ITEMS: { name: IconMorphName; label: string; off: string; on: string }[] = [
  { name: "menu", label: "Menu", off: "Menu", on: "Close" },
  { name: "play", label: "Playback", off: "Play", on: "Pause" },
  { name: "plus", label: "Add", off: "Plus", on: "Check" },
  { name: "copy", label: "Copy", off: "Copy", on: "Copied" },
  { name: "theme", label: "Theme", off: "Sun", on: "Moon" },
  { name: "chevron", label: "Chevron", off: "Down", on: "Up" },
  { name: "bell", label: "Alerts", off: "Muted", on: "Active" },
  { name: "heart", label: "Favorite", off: "Like", on: "Liked" },
];

const DEPLOY_SWAP_STATES: ActionSwapState[] = [
  {
    id: "deploy",
    label: "Deploy release",
    icon: <Rocket className={tw("size-4")} />,
    tone: "accent",
    pendingLabel: "Deploying",
  },
  { id: "deployed", label: "Deployed", icon: <Check className={tw("size-4")} />, tone: "success", holdFor: 1800 },
  {
    id: "rollback",
    label: "Roll back",
    icon: <RotateCcw className={tw("size-4")} />,
    tone: "warning",
    pendingLabel: "Rolling back",
  },
];

const FOLLOW_SWAP_STATES: ActionSwapState[] = [
  { id: "follow", label: "Follow team", icon: <Plus className={tw("size-4")} />, tone: "neutral" },
  { id: "following", label: "Following", icon: <Check className={tw("size-4")} />, tone: "quiet" },
];

export function ActionsDemos() {
  const { theme, setTheme } = useArcTheme();

  // 1. Button
  const [buttonLoading, setButtonLoading] = useState(false);
  const [buttonCount, setButtonCount] = useState(0);

  // 2. ActionSwap
  const [deploySwapValue, setDeploySwapValue] = useState("deploy");
  const [followSwapValue, setFollowSwapValue] = useState("follow");
  const [swapLog, setSwapLog] = useState("Ready to deploy");

  // 3. ActionButton
  const [savedRevision, setSavedRevision] = useState(14);
  const [shouldFailAction, setShouldFailAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // 4. SplitButton
  const [splitMode, setSplitMode] = useState<"publish" | "schedule" | "draft">("publish");
  const [splitLog, setSplitLog] = useState("Click primary button or open alternatives menu");

  // 5. ButtonGroup
  const [groupShared, setGroupShared] = useState(false);
  const [groupVariant, setGroupVariant] = useState<"outline" | "solid">("outline");
  const [groupLog, setGroupLog] = useState("Select any toolbar segment");

  // 6. FloatingButtonGroup
  const [floatingPinned, setFloatingPinned] = useState(false);
  const [floatingPreview, setFloatingPreview] = useState(true);
  const [floatingCopied, setFloatingCopied] = useState(false);
  const [floatingLog, setFloatingLog] = useState("Hover across the tray to see the gliding highlight");

  // 7. ExpandingButtonGroup
  const [expandingLog, setExpandingLog] = useState("Hover or focus icons to reveal labels");

  // 8. DropdownMenu
  const [dropdownLog, setDropdownLog] = useState("No menu action triggered yet");

  // 9. ContextMenu
  const [contextPinned, setContextPinned] = useState(false);
  const [contextLog, setContextLog] = useState("Right-click anywhere inside the canvas card");

  // 10. CopyButton
  const [copyCount, setCopyCount] = useState(0);

  // 15. HoldToConfirm
  const [holdDeleted, setHoldDeleted] = useState(false);
  const [holdArchived, setHoldArchived] = useState(false);
  const [holdActive, setHoldActive] = useState(false);

  // 16. SwipeActions
  const [messages, setMessages] = useState<InboxMessage[]>(INITIAL_MESSAGES);
  const [swipeLog, setSwipeLog] = useState("Swipe a row left/right or click the ⋯ menu");

  // 17. Reactions
  const [reactions, setReactions] = useState<Reaction[]>([
    { id: "thumbs", count: 8, reacted: true },
    { id: "sparkles", count: 4, reacted: false },
    { id: "rocket", count: 2, reacted: false },
  ]);
  const [reactionLog, setReactionLog] = useState("Click a reaction pill or + to add more");

  // 18. UserMenu
  const [userStatus, setUserStatus] = useState<UserStatus>("available");
  const [userMenuTheme, setUserMenuTheme] = useState<ThemePreference>(theme);
  const [userMenuLog, setUserMenuLog] = useState("Signed in as Olivia Bennett");

  // 19. IconMorph
  const [morphStates, setMorphStates] = useState<Record<IconMorphName, boolean>>({
    menu: false,
    play: false,
    plus: false,
    copy: false,
    theme: false,
    chevron: false,
    bell: true,
    heart: false,
  });

  // 20. ConfirmMorph
  const [confirmPressState, setConfirmPressState] = useState<ConfirmMorphState>("idle");
  const [confirmLog, setConfirmLog] = useState("Try press, hold, or countdown confirmation flows");

  const splitLabels: Record<"publish" | "schedule" | "draft", string> = {
    publish: "Publish changes",
    schedule: "Schedule release",
    draft: "Save as draft",
  };

  const splitActions: SplitButtonAction[] = [
    {
      label: "Publish immediately",
      icon: <Send className={tw("size-4")} />,
      onSelect: () => {
        setSplitMode("publish");
        setSplitLog("Switched primary action to Publish changes");
      },
    },
    {
      label: "Schedule for tomorrow",
      icon: <RefreshCw className={tw("size-4")} />,
      onSelect: () => {
        setSplitMode("schedule");
        setSplitLog("Switched primary action to Schedule release");
      },
    },
    {
      label: "Save as draft",
      icon: <Bookmark className={tw("size-4")} />,
      onSelect: () => {
        setSplitMode("draft");
        setSplitLog("Switched primary action to Save as draft");
      },
    },
    {
      label: "Discard draft",
      icon: <Trash2 className={tw("size-4")} />,
      destructive: true,
      onSelect: () => {
        setSplitLog("Triggered destructive Discard draft action");
      },
    },
  ];

  const buttonGroupItems: ButtonGroupItem[] = [
    {
      id: "edit",
      label: "Edit",
      icon: <Edit3 className={tw("size-4")} />,
      onSelect: () => setGroupLog("Opened editor mode"),
    },
    {
      id: "share",
      label: groupShared ? "Copied" : "Share",
      reserve: ["Share", "Copied"],
      icon: groupShared ? <Check className={tw("size-4")} /> : <Share2 className={tw("size-4")} />,
      onSelect: () => {
        setGroupShared(true);
        setGroupLog("Copied share link to clipboard");
        window.setTimeout(() => setGroupShared(false), 1600);
      },
    },
    {
      id: "export",
      label: "Export",
      icon: <Download className={tw("size-4")} />,
      onSelect: () => setGroupLog("Exported report bundle"),
    },
  ];

  const buttonGroupMenu: ButtonGroupMenu = {
    label: "More document actions",
    items: [
      {
        id: "dup",
        label: "Duplicate",
        icon: <Copy className={tw("size-4")} />,
        onSelect: () => setGroupLog("Duplicated document"),
      },
      {
        id: "archive",
        label: "Archive",
        icon: <Archive className={tw("size-4")} />,
        onSelect: () => setGroupLog("Archived document"),
      },
      {
        id: "delete",
        label: "Delete",
        icon: <Trash2 className={tw("size-4")} />,
        destructive: true,
        onSelect: () => setGroupLog("Deleted document"),
      },
    ],
  };

  const floatingItems: FloatingButtonGroupItem[] = [
    {
      id: "preview",
      label: "Live preview",
      icon: <Eye className={tw("size-4")} />,
      pressed: floatingPreview,
      shortcut: "⌘P",
      onSelect: () => {
        setFloatingPreview((prev) => !prev);
        setFloatingLog(floatingPreview ? "Paused live preview" : "Enabled live preview");
      },
    },
    {
      id: "pin",
      label: floatingPinned ? "Pinned" : "Pin board",
      reserveLabels: ["Pin board", "Pinned"],
      icon: <Pin className={tw("size-4")} />,
      pressed: floatingPinned,
      onSelect: () => {
        setFloatingPinned((prev) => !prev);
        setFloatingLog(floatingPinned ? "Unpinned board" : "Pinned board to sidebar");
      },
    },
    { type: "separator", id: "sep-1" },
    {
      id: "copy-link",
      label: floatingCopied ? "Copied" : "Copy link",
      reserveLabels: ["Copy link", "Copied"],
      icon: floatingCopied ? <Check className={tw("size-4")} /> : <Link2 className={tw("size-4")} />,
      shortcut: "⌘L",
      onSelect: () => {
        setFloatingCopied(true);
        setFloatingLog("Copied selection link");
        window.setTimeout(() => setFloatingCopied(false), 1500);
      },
    },
    {
      id: "layers",
      label: "Inspect layers",
      icon: <Layers className={tw("size-4")} />,
      iconOnly: true,
      shortcut: "⌘⇧L",
      onSelect: () => setFloatingLog("Opened layers inspector"),
    },
  ];

  const expandingItems: ExpandingButtonGroupItem[] = [
    {
      id: "star",
      label: "Star",
      doneLabel: "Starred",
      icon: <Star className={tw("size-4")} />,
      onSelect: async () => {
        await delay(450);
        setExpandingLog("Starred item");
      },
    },
    {
      id: "archive",
      label: "Archive",
      doneLabel: "Archived",
      icon: <Archive className={tw("size-4")} />,
      onSelect: async () => {
        await delay(550);
        setExpandingLog("Archived item");
      },
    },
    {
      id: "export",
      label: "Upload",
      doneLabel: "Uploaded",
      icon: <Upload className={tw("size-4")} />,
      onSelect: async () => {
        await delay(600);
        setExpandingLog("Uploaded artifact");
      },
    },
    {
      id: "delete",
      label: "Delete",
      doneLabel: "Deleted",
      icon: <Trash2 className={tw("size-4")} />,
      tone: "danger",
      onSelect: async () => {
        await delay(500);
        setExpandingLog("Deleted item");
      },
    },
  ];

  const dropdownItems: DropdownItem[] = [
    {
      label: "New collection",
      icon: <FolderPlus className={tw("size-4")} />,
      onSelect: () => setDropdownLog("Created new collection"),
    },
    {
      label: "Duplicate workspace",
      icon: <Copy className={tw("size-4")} />,
      onSelect: () => setDropdownLog("Duplicated workspace"),
    },
    {
      label: "Open in new tab",
      icon: <ExternalLink className={tw("size-4")} />,
      onSelect: () => setDropdownLog("Opened preview tab"),
    },
    {
      label: "Archive workspace",
      icon: <Archive className={tw("size-4")} />,
      separatorBefore: true,
      onSelect: () => setDropdownLog("Archived workspace"),
    },
    {
      label: "Delete permanently",
      icon: <Trash2 className={tw("size-4")} />,
      destructive: true,
      onSelect: () => setDropdownLog("Triggered delete permanently"),
    },
  ];

  const contextItems: ContextMenuItem[] = [
    {
      id: "copy-url",
      label: "Copy card link",
      icon: <Link2 className={tw("size-4")} />,
      onSelect: () => setContextLog("Copied card permalink"),
    },
    {
      id: "pin-card",
      label: contextPinned ? "Unpin card" : "Pin to top",
      icon: <Pin className={tw("size-4")} />,
      checked: contextPinned,
      onSelect: () => {
        setContextPinned((prev) => !prev);
        setContextLog(contextPinned ? "Unpinned card" : "Pinned card to top");
      },
    },
    {
      id: "export-png",
      label: "Export snapshot",
      icon: <Download className={tw("size-4")} />,
      onSelect: () => setContextLog("Exported PNG snapshot"),
    },
    {
      id: "remove",
      label: "Remove card",
      icon: <Trash2 className={tw("size-4")} />,
      destructive: true,
      onSelect: () => setContextLog("Triggered Remove card"),
    },
  ];

  const userMenuItems: UserMenuItem[] = [
    {
      label: "Profile & bio",
      icon: <User className={tw("size-4")} />,
      keys: ["⌘", "P"],
      onSelect: () => setUserMenuLog("Opened Profile & bio"),
    },
    {
      label: "Billing & invoices",
      icon: <CreditCard className={tw("size-4")} />,
      onSelect: () => setUserMenuLog("Opened Billing & invoices"),
    },
    {
      label: "Workspace settings",
      icon: <Settings className={tw("size-4")} />,
      keys: ["⌘", ","],
      onSelect: () => setUserMenuLog("Opened Workspace settings"),
    },
    {
      label: "Notifications",
      icon: <Bell className={tw("size-4")} />,
      onSelect: () => setUserMenuLog("Opened Notifications"),
    },
  ];

  const allMorphed = ICON_MORPH_ITEMS.every((item) => morphStates[item.name]);

  return (
    <div className={tw("flex flex-col gap-8")}>
      <header className={tw("flex flex-col gap-4")}>
        <div className={tw("flex flex-wrap items-center gap-2")}>
          <Badge tone="neutral" size="sm">
            {ACTION_ITEMS.length} components
          </Badge>
          <Badge tone="success" size="sm" dot>
            Live interactive state
          </Badge>
        </div>
        <h1 className={tw("font-display text-3xl font-medium tracking-tight text-foreground")}>Actions</h1>
        <p className={tw("max-w-2xl text-sm leading-relaxed text-muted-foreground")}>
          Buttons, async triggers, grouped toolbars, menus, hold and swipe gestures, stateful icons, and all four View
          Transition theme switches.
        </p>
        <div className={tw("flex flex-wrap gap-1.5")}>
          {ACTION_ITEMS.map((item) => (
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
        {/* 1. button */}
        <DemoStage
          id="button"
          title="Button"
          description="Responsive press spring, loading spinner, and width-morphing label across all four variants and three sizes."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>clicks: {buttonCount}</span>}
        >
          <div className={tw("flex flex-col gap-5")}>
            <div className={tw("flex flex-wrap items-center gap-3")}>
              <Button variant="primary" onClick={() => setButtonCount((c) => c + 1)}>
                Primary
              </Button>
              <Button variant="secondary" onClick={() => setButtonCount((c) => c + 1)}>
                Secondary
              </Button>
              <Button variant="ghost" onClick={() => setButtonCount((c) => c + 1)}>
                Ghost
              </Button>
              <Button variant="danger" onClick={() => setButtonCount((c) => c + 1)}>
                Danger
              </Button>
            </div>
            <div className={tw("flex flex-wrap items-center gap-3")}>
              <Button size="sm" variant="secondary" onClick={() => setButtonCount((c) => c + 1)}>
                Small
              </Button>
              <Button size="md" variant="secondary" onClick={() => setButtonCount((c) => c + 1)}>
                Medium
              </Button>
              <Button size="lg" variant="secondary" onClick={() => setButtonCount((c) => c + 1)}>
                Large
              </Button>
              <Button
                variant="primary"
                loading={buttonLoading}
                onClick={async () => {
                  setButtonLoading(true);
                  await delay(1200);
                  setButtonLoading(false);
                  setButtonCount((c) => c + 1);
                }}
              >
                {buttonLoading ? "Saving changes" : "Test async loading"}
              </Button>
            </div>
          </div>
        </DemoStage>

        {/* 2. action-swap */}
        <DemoStage
          id="action-swap"
          title="Action swap"
          description="Swap an action label, icon, and tone in place with optional async pending phases and timed auto-advance."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{swapLog}</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ActionSwap
              states={DEPLOY_SWAP_STATES}
              value={deploySwapValue}
              onValueChange={(nextId, state) => {
                setDeploySwapValue(nextId);
                setSwapLog(`State -> ${state.label}`);
              }}
              onAction={async (next) => {
                if (next.id === "deployed" || next.id === "deploy") {
                  await delay(850);
                }
              }}
            />
            <ActionSwap
              states={FOLLOW_SWAP_STATES}
              value={followSwapValue}
              size="sm"
              onValueChange={(nextId, state) => {
                setFollowSwapValue(nextId);
                setSwapLog(`Follow -> ${state.label}`);
              }}
              onAction={async () => {
                await delay(450);
              }}
            />
          </div>
        </DemoStage>

        {/* 3. action-button */}
        <DemoStage
          id="action-button"
          title="Action button"
          description="Async commit button that morphs width smoothly through pending and confirmed states before resetting."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setShouldFailAction((f) => !f);
                setActionError(null);
              }}
            >
              Mode: {shouldFailAction ? "Simulate error" : "Succeed"}
            </Button>
          }
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ActionButton
              label="Save revision"
              pendingLabel="Publishing"
              successLabel={`Saved v${savedRevision + 1}`}
              onAction={async () => {
                setActionError(null);
                await delay(900);
                if (shouldFailAction) {
                  throw new Error("Network timeout — try again.");
                }
                setSavedRevision((rev) => rev + 1);
              }}
              onActionError={(err) => {
                setActionError(err instanceof Error ? err.message : "Action failed");
              }}
            />
            <span className={tw("text-sm text-muted-foreground")}>
              {actionError ? (
                <span className={tw("text-red-500")}>{actionError}</span>
              ) : (
                `Current saved revision: v${savedRevision}`
              )}
            </span>
          </div>
        </DemoStage>

        {/* 4. split-button */}
        <DemoStage
          id="split-button"
          title="Split button"
          description="Primary action paired with an attached dropdown menu of nearby alternatives; label morphs when switching mode."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{splitLog}</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <SplitButton
              label={splitLabels[splitMode]}
              icon={
                splitMode === "publish" ? (
                  <Send className={tw("size-4")} />
                ) : splitMode === "schedule" ? (
                  <RefreshCw className={tw("size-4")} />
                ) : (
                  <Bookmark className={tw("size-4")} />
                )
              }
              actions={splitActions}
              onClick={() => setSplitLog(`Executed: ${splitLabels[splitMode]}`)}
            />
            <SplitButton
              variant="secondary"
              label="Download CSV"
              icon={<Download className={tw("size-4")} />}
              actions={[
                { label: "Download JSON", onSelect: () => setSplitLog("Downloaded JSON export") },
                { label: "Download Parquet", onSelect: () => setSplitLog("Downloaded Parquet export") },
              ]}
              onClick={() => setSplitLog("Downloaded CSV export")}
            />
          </div>
        </DemoStage>

        {/* 5. button-group */}
        <DemoStage
          id="button-group"
          title="Button group"
          description="Joined toolbar controls with hairline dividers, gliding hover highlight, and optional trailing overflow menu."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setGroupVariant((v) => (v === "outline" ? "solid" : "outline"))}
            >
              Variant: {groupVariant}
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-3")}>
            <div className={tw("flex flex-wrap items-center gap-4")}>
              <ButtonGroup
                label="Document toolbar"
                variant={groupVariant}
                items={buttonGroupItems}
                menu={buttonGroupMenu}
              />
              <ButtonGroup
                label="Playback controls"
                size="sm"
                variant={groupVariant}
                items={[
                  {
                    id: "play",
                    label: "Play",
                    icon: <Play className={tw("size-3.5")} />,
                    iconOnly: true,
                    onSelect: () => setGroupLog("Started playback"),
                  },
                  {
                    id: "pause",
                    label: "Pause",
                    icon: <Pause className={tw("size-3.5")} />,
                    iconOnly: true,
                    onSelect: () => setGroupLog("Paused playback"),
                  },
                  {
                    id: "more",
                    label: "Options",
                    icon: <MoreHorizontal className={tw("size-3.5")} />,
                    iconOnly: true,
                    onSelect: () => setGroupLog("Opened playback options"),
                  },
                ]}
              />
            </div>
            <p className={tw("font-mono text-xs text-muted-foreground")}>{groupLog}</p>
          </div>
        </DemoStage>

        {/* 6. floating-button-group */}
        <DemoStage
          id="floating-button-group"
          title="Floating button group"
          description="Soft separated controls in a muted or raised floating tray sharing a single gliding active highlight."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{floatingLog}</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-5")}>
            <FloatingButtonGroup label="Board actions" variant="floating" items={floatingItems} />
            <FloatingButtonGroup
              label="Muted bar"
              variant="muted"
              size="sm"
              items={[
                {
                  id: "star",
                  label: "Star",
                  icon: <Star className={tw("size-3.5")} />,
                  onSelect: () => setFloatingLog("Starred board"),
                },
                {
                  id: "share",
                  label: "Share",
                  icon: <Share2 className={tw("size-3.5")} />,
                  onSelect: () => setFloatingLog("Opened share sheet"),
                },
              ]}
            />
          </div>
        </DemoStage>

        {/* 7. expanding-button-group */}
        <DemoStage
          id="expanding-button-group"
          title="Expanding button group"
          description="Compact icon buttons that expand smoothly to reveal labels on hover/focus and confirm async actions in place."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{expandingLog}</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ExpandingButtonGroup label="Message actions" defaultExpanded="star" items={expandingItems} />
          </div>
        </DemoStage>

        {/* 8. dropdown-menu */}
        <DemoStage
          id="dropdown-menu"
          title="Dropdown menu"
          description="Focused action menu anchored to a trigger with gliding hover highlight, separators, and destructive styling."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{dropdownLog}</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <DropdownMenu
              label="Workspace actions"
              icon={<Settings className={tw("size-4")} />}
              items={dropdownItems}
            />
          </div>
        </DemoStage>

        {/* 9. context-menu */}
        <DemoStage
          id="context-menu"
          title="Context menu"
          description="Right-click secondary action menu growing from the pointer position with checked states and keyboard navigation."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{contextLog}</span>}
        >
          <ContextMenu items={contextItems} label="Canvas card actions">
            <div
              className={tw(
                "flex min-h-32 cursor-context-menu flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/70 p-6 text-center transition-colors hover:border-foreground/30",
              )}
            >
              <div className={tw("flex items-center gap-2 text-sm font-medium text-foreground")}>
                <span>Right-click anywhere on this surface</span>
                {contextPinned ? (
                  <Badge tone="info" size="sm">
                    Pinned
                  </Badge>
                ) : null}
              </div>
              <p className={tw("text-xs text-muted-foreground")}>
                Opens at the exact pointer coordinates and supports Arrow keys + Enter.
              </p>
            </div>
          </ContextMenu>
        </DemoStage>

        {/* 10. copy-button */}
        <DemoStage
          id="copy-button"
          title="Copy button"
          description="One-click clipboard copy with spring-drawn checkmark confirmation in outline, plain, and icon-only variants."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>copied: {copyCount}×</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <div
              className={tw(
                "flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 font-mono text-xs text-foreground",
              )}
            >
              <span>pnpm dlx shadcn@latest add @uiarc/button</span>
              <CopyButton
                value="pnpm dlx shadcn@latest add @uiarc/button"
                variant="plain"
                iconOnly
                onCopied={() => setCopyCount((c) => c + 1)}
              />
            </div>
            <CopyButton
              value="https://uiarc.dev/playground/actions"
              label="Copy URL"
              onCopied={() => setCopyCount((c) => c + 1)}
            />
            <CopyButton
              value="arc_live_9f8a7c6d5e4b3a21"
              label="Copy API key"
              variant="plain"
              onCopied={() => setCopyCount((c) => c + 1)}
            />
          </div>
        </DemoStage>

        {/* 11. theme-switch (reveal) */}
        <DemoStage
          id="theme-switch"
          title="Theme switch (Reveal)"
          description="Light/dark toggle triggering a circular View Transition reveal expanding outward from the button."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>theme: {theme}</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ThemeSwitch
              theme={theme}
              variant="reveal"
              label="Reveal transition"
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
            <ThemeSwitch
              theme={theme}
              variant="reveal"
              iconOnly
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
          </div>
        </DemoStage>

        {/* 12. theme-switch-eclipse */}
        <DemoStage
          id="theme-switch-eclipse"
          title="Theme switch (Eclipse)"
          description="Light/dark toggle whose View Transition sweeps across the viewport like a solar eclipse."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>variant: eclipse</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ThemeSwitch
              theme={theme}
              variant="eclipse"
              label="Eclipse transition"
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
            <ThemeSwitch
              theme={theme}
              variant="eclipse"
              iconOnly
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
          </div>
        </DemoStage>

        {/* 13. theme-switch-split */}
        <DemoStage
          id="theme-switch-split"
          title="Theme switch (Split)"
          description="Light/dark toggle opening the next theme cleanly from a centered vertical seam."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>variant: split</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ThemeSwitch
              theme={theme}
              variant="split"
              label="Split transition"
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
            <ThemeSwitch
              theme={theme}
              variant="split"
              iconOnly
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
          </div>
        </DemoStage>

        {/* 14. theme-switch-rise */}
        <DemoStage
          id="theme-switch-rise"
          title="Theme switch (Rise)"
          description="Light/dark toggle lifting the new theme smoothly upward into place."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>variant: rise</span>}
        >
          <div className={tw("flex flex-wrap items-center gap-4")}>
            <ThemeSwitch
              theme={theme}
              variant="rise"
              label="Rise transition"
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
            <ThemeSwitch
              theme={theme}
              variant="rise"
              iconOnly
              onThemeChange={(next, variant, trigger) => setTheme(next, variant, trigger)}
            />
          </div>
        </DemoStage>

        {/* 15. hold-to-confirm */}
        <DemoStage
          id="hold-to-confirm"
          title="Hold to confirm"
          description="Destructive and sensitive actions confirmed by pressing and holding (pointer or Space/Enter) with progressive fill."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setHoldDeleted(false);
                setHoldArchived(false);
              }}
            >
              <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
              <span>Reset</span>
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-3")}>
            <div className={tw("flex flex-wrap items-center gap-4")}>
              <HoldToConfirm
                label="Hold to delete project"
                confirmedLabel="Project deleted"
                tone="danger"
                duration={1200}
                confirmed={holdDeleted}
                onConfirm={() => setHoldDeleted(true)}
                onHoldChange={setHoldActive}
              />
              <HoldToConfirm
                label="Hold to archive workspace"
                confirmedLabel="Archived"
                tone="accent"
                icon={<Archive className={tw("size-4")} />}
                duration={1000}
                confirmed={holdArchived}
                onConfirm={() => setHoldArchived(true)}
              />
            </div>
            <p className={tw("font-mono text-xs text-muted-foreground")}>
              {holdActive
                ? "Keep holding to complete..."
                : holdDeleted || holdArchived
                  ? "Confirmed! Click Reset in the header to test again."
                  : "Press and hold either button (or focus + hold Space/Enter)."}
            </p>
          </div>
        </DemoStage>

        {/* 16. swipe-actions */}
        <DemoStage
          id="swipe-actions"
          title="Swipe actions"
          description="Reveal leading and trailing row actions by swiping horizontally or using the accessible overflow menu."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setMessages(INITIAL_MESSAGES);
                setSwipeLog("Restored all 4 inbox messages");
              }}
            >
              <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
              <span>Reset inbox</span>
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-3")}>
            <p className={tw("font-mono text-xs text-muted-foreground")}>{swipeLog}</p>
            {messages.length === 0 ? (
              <div
                className={tw(
                  "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card/50 py-10 text-center",
                )}
              >
                <p className={tw("text-sm text-muted-foreground")}>Inbox zero! All rows have been triaged.</p>
                <Button size="sm" variant="secondary" onClick={() => setMessages(INITIAL_MESSAGES)}>
                  Restore messages
                </Button>
              </div>
            ) : (
              <SwipeActions label="Demo inbox">
                {messages.map((msg) => (
                  <SwipeActionsRow
                    key={msg.id}
                    label={msg.subject}
                    leading={[
                      {
                        label: msg.unread ? "Mark read" : "Mark unread",
                        icon: msg.unread ? <MailOpen className={tw("size-4")} /> : <Mail className={tw("size-4")} />,
                        tone: "accent",
                        keepRow: true,
                        onSelect: () => {
                          setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, unread: !m.unread } : m)));
                          setSwipeLog(`${msg.unread ? "Read" : "Marked unread"}: ${msg.subject}`);
                        },
                      },
                    ]}
                    trailing={[
                      {
                        label: "Archive",
                        icon: <Archive className={tw("size-4")} />,
                        tone: "neutral",
                        onSelect: () => {
                          setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                          setSwipeLog(`Archived: ${msg.subject}`);
                        },
                      },
                      {
                        label: "Delete",
                        icon: <Trash2 className={tw("size-4")} />,
                        tone: "danger",
                        onSelect: () => {
                          setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                          setSwipeLog(`Deleted: ${msg.subject}`);
                        },
                      },
                    ]}
                  >
                    <div className={tw("flex items-start gap-3 px-4 py-3")}>
                      <img
                        src={msg.avatar}
                        alt={msg.sender}
                        className={tw("mt-0.5 size-9 shrink-0 rounded-full border border-border")}
                      />
                      <div className={tw("min-w-0 flex-1")}>
                        <div className={tw("flex items-center justify-between gap-2")}>
                          <div className={tw("flex items-center gap-2 truncate")}>
                            {msg.unread ? <span className={tw("size-2 shrink-0 rounded-full bg-blue-500")} /> : null}
                            <span className={tw("truncate text-sm font-medium text-foreground")}>{msg.sender}</span>
                          </div>
                          <span className={tw("shrink-0 font-mono text-xs text-muted-foreground")}>{msg.time}</span>
                        </div>
                        <p className={tw("truncate text-sm text-foreground/90")}>{msg.subject}</p>
                        <p className={tw("truncate text-xs text-muted-foreground")}>{msg.preview}</p>
                      </div>
                    </div>
                  </SwipeActionsRow>
                ))}
              </SwipeActions>
            )}
          </div>
        </DemoStage>

        {/* 17. reactions */}
        <DemoStage
          id="reactions"
          title="Reactions"
          description="Reaction bar with rolling count updates, spring pop feedback, and an inline add-reaction picker."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{reactionLog}</span>}
        >
          <div className={tw("flex flex-col gap-3 rounded-lg border border-border bg-card p-4")}>
            <div className={tw("flex items-center gap-2.5")}>
              <img
                src={media("people/sofia-ramirez.svg")}
                alt="Sofia Ramirez"
                className={tw("size-8 rounded-full border border-border")}
              />
              <div>
                <p className={tw("text-sm font-medium text-foreground")}>Sofia Ramirez</p>
                <p className={tw("text-xs text-muted-foreground")}>
                  Just shipped the spring physics overhaul for all action controls.
                </p>
              </div>
            </div>
            <Reactions
              options={REACTION_OPTIONS}
              value={reactions}
              onValueChange={(next, change) => {
                setReactions(next);
                setReactionLog(`${change.reacted ? "Added" : "Removed"} "${change.id}" reaction`);
              }}
            />
          </div>
        </DemoStage>

        {/* 18. user-menu */}
        <DemoStage
          id="user-menu"
          title="User menu"
          description="Account menu behind an avatar trigger with presence status switcher, inline theme preference, shortcuts, and async sign-out."
          controls={<span className={tw("font-mono text-xs text-muted-foreground")}>{userMenuLog}</span>}
        >
          <div
            className={tw(
              "flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-3",
            )}
          >
            <div className={tw("flex items-center gap-2 text-xs text-muted-foreground")}>
              <span>Status:</span>
              <Badge
                tone={userStatus === "available" ? "success" : userStatus === "busy" ? "danger" : "warning"}
                size="sm"
                dot
              >
                {userStatus}
              </Badge>
            </div>
            <UserMenu
              user={{
                name: "Olivia Bennett",
                email: "olivia@imperfectlabs.co",
                plan: "Studio",
                avatarSrc: media("people/olivia-bennett.svg"),
              }}
              showName
              status={userStatus}
              onStatusChange={(next) => {
                setUserStatus(next);
                setUserMenuLog(`Presence -> ${next}`);
              }}
              theme={userMenuTheme}
              onThemeChange={(next) => {
                setUserMenuTheme(next);
                if (next === "light" || next === "dark") {
                  setTheme(next, "reveal");
                }
                setUserMenuLog(`Theme preference -> ${next}`);
              }}
              items={userMenuItems}
              signOutKeys={["⇧", "⌘", "Q"]}
              onSignOut={async () => {
                await delay(700);
                setUserMenuLog("Simulated sign-out completed");
              }}
            />
          </div>
        </DemoStage>

        {/* 19. icon-morph */}
        <DemoStage
          id="icon-morph"
          title="Icon morph"
          description="All eight stateful geometric icons morphing smoothly between resting and active states."
          controls={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const next = !allMorphed;
                setMorphStates({
                  menu: next,
                  play: next,
                  plus: next,
                  copy: next,
                  theme: next,
                  chevron: next,
                  bell: next,
                  heart: next,
                });
              }}
            >
              {allMorphed ? "Reset all" : "Morph all 8"}
            </Button>
          }
        >
          <div className={tw("grid grid-cols-2 gap-3 sm:grid-cols-4")}>
            {ICON_MORPH_ITEMS.map((item) => {
              const active = morphStates[item.name];
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setMorphStates((prev) => ({
                      ...prev,
                      [item.name]: !prev[item.name],
                    }))
                  }
                  className={tw(
                    "flex flex-col items-center gap-2 rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/30",
                  )}
                >
                  <IconMorph name={item.name} state={active} size={26} />
                  <div className={tw("flex flex-col items-center")}>
                    <span className={tw("text-xs font-medium text-foreground")}>{item.label}</span>
                    <span className={tw("font-mono text-[11px] text-muted-foreground")}>
                      {active ? item.on : item.off}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </DemoStage>

        {/* 20. confirm-morph */}
        <DemoStage
          id="confirm-morph"
          title="Confirm morph"
          description="Destructive and sensitive triggers that morph inline through press, hold, or countdown confirmation, pending, done, and undo."
          controls={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setConfirmPressState("idle");
                setConfirmLog("Reset ConfirmMorph states");
              }}
            >
              <RotateCcw className={tw("size-3.5")} aria-hidden="true" />
              <span>Reset</span>
            </Button>
          }
        >
          <div className={tw("flex flex-col gap-4")}>
            <div className={tw("flex flex-wrap items-center gap-4")}>
              <ConfirmMorph
                label="Delete project"
                icon={<Trash2 className={tw("size-4")} />}
                prompt="Delete 12 assets?"
                confirmLabel="Delete"
                doneLabel="Deleted"
                confirmMode="press"
                state={confirmPressState}
                onStateChange={setConfirmPressState}
                onConfirm={async () => {
                  await delay(800);
                  setConfirmLog("Press mode: deleted 12 assets");
                }}
                onUndo={async () => {
                  await delay(500);
                  setConfirmLog("Press mode: restored 12 assets");
                }}
              />
              <ConfirmMorph
                label="Purge cache"
                icon={<Flame className={tw("size-4")} />}
                prompt="Hold to purge edge cache?"
                confirmLabel="Hold to purge"
                pendingLabel="Purging"
                doneLabel="Cache purged"
                confirmMode="hold"
                holdDuration={900}
                onConfirm={async () => {
                  await delay(700);
                  setConfirmLog("Hold mode: edge cache purged");
                }}
              />
              <ConfirmMorph
                label="Send broadcast"
                icon={<Send className={tw("size-4")} />}
                prompt="Send to 2,400 subscribers?"
                confirmLabel="Send"
                pendingLabel="Sending"
                doneLabel="Broadcast sent"
                tone="neutral"
                confirmMode="countdown"
                countdown={3}
                countdownLabel="Sending in"
                onConfirm={async () => {
                  await delay(700);
                  setConfirmLog("Countdown mode: broadcast sent");
                }}
                onCancel={() => setConfirmLog("Countdown canceled before send")}
              />
            </div>
            <p className={tw("font-mono text-xs text-muted-foreground")}>{confirmLog}</p>
          </div>
        </DemoStage>
      </div>
    </div>
  );
}
