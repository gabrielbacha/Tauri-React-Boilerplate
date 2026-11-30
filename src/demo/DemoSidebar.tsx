import { useLocation, useNavigate } from "@tanstack/react-router";
import Activity from "lucide-react/dist/esm/icons/activity.mjs";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left.mjs";
import ArrowUpRight from "lucide-react/dist/esm/icons/arrow-up-right.mjs";
import Blocks from "lucide-react/dist/esm/icons/blocks.mjs";
import Briefcase from "lucide-react/dist/esm/icons/briefcase.mjs";
import Building2 from "lucide-react/dist/esm/icons/building-2.mjs";
import ChartLine from "lucide-react/dist/esm/icons/chart-line.mjs";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down.mjs";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.mjs";
import ChevronsUpDown from "lucide-react/dist/esm/icons/chevrons-up-down.mjs";
import CodeXml from "lucide-react/dist/esm/icons/code-xml.mjs";
import CreditCard from "lucide-react/dist/esm/icons/credit-card.mjs";
import FileSpreadsheet from "lucide-react/dist/esm/icons/file-spreadsheet.mjs";
import FolderKanban from "lucide-react/dist/esm/icons/folder-kanban.mjs";
import HeartPulse from "lucide-react/dist/esm/icons/heart-pulse.mjs";
import KeyRound from "lucide-react/dist/esm/icons/key-round.mjs";
import Layers from "lucide-react/dist/esm/icons/layers.mjs";
import LayoutGrid from "lucide-react/dist/esm/icons/layout-grid.mjs";
import LogOut from "lucide-react/dist/esm/icons/log-out.mjs";
import Moon from "lucide-react/dist/esm/icons/moon.mjs";
import Pin from "lucide-react/dist/esm/icons/pin.mjs";
import Repeat2 from "lucide-react/dist/esm/icons/repeat-2.mjs";
import Settings from "lucide-react/dist/esm/icons/settings.mjs";
import Sparkles from "lucide-react/dist/esm/icons/sparkles.mjs";
import Sun from "lucide-react/dist/esm/icons/sun.mjs";
import User from "lucide-react/dist/esm/icons/user.mjs";
import Users from "lucide-react/dist/esm/icons/users.mjs";
import { useId, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";

import { Avatar } from "@/components/arc/avatar/avatar";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/common/Menu";
import NavItem from "@/components/layout/NavItem";
import SidebarSearch from "@/components/layout/SidebarSearch";
import { useDesktop } from "@/context/DesktopContext";
import { notify } from "@/utils/notify";

import { ACCOUNT, COMPANIES, CUSTOMERS, PINNED, PROJECTS, SEATS, type Tone } from "./data";
import { demoSlug, type DemoSlug } from "./demo-route";
import { Mark, toneColor } from "./ui";

import styles from "./DemoSidebar.module.css";
import account from "@/components/layout/AppMenu.module.css";

type Icon = ComponentType<{ "aria-hidden"?: boolean | "true"; style?: CSSProperties }>;

const MAIN: [DemoSlug, string, Icon, string?][] = [
  ["overview", "Overview", LayoutGrid],
  ["analytics", "Analytics", ChartLine],
  ["customers", "Customers", Building2, String(CUSTOMERS.filter((item) => item.health === "At risk").length)],
  ["projects", "Projects", FolderKanban],
  ["team", "Team", Users],
  ["activity", "Activity", Activity],
];

const WORKSPACE: [DemoSlug, string, Icon][] = [
  ["status", "Status", HeartPulse],
  ["integrations", "Integrations", Blocks],
  ["developers", "Developers", CodeXml],
  ["billing", "Billing", CreditCard],
  ["settings", "Settings", Settings],
];

const ACTIVE_PROJECTS: [string, Icon, Tone][] = [
  ["Shift swap marketplace", Repeat2, "violet"],
  ["SAML single sign-on", KeyRound, "green"],
  ["Demand forecasting", Sparkles, "amber"],
  ["Payroll export", FileSpreadsheet, "sky"],
];

/** The demo's mark: two stacked triangles, a north arrow. */
function NorthstarMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5 17 12.5H7Z" fill="currentColor" />
      <path d="M7 14.5h10l-5 7Z" fill="currentColor" opacity=".42" />
    </svg>
  );
}

function Group({
  title,
  icon: GroupIcon,
  action,
  children,
}: {
  title: string;
  icon: Icon;
  action?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <div className={styles.group}>
      <div className={styles.groupHead}>
        <button
          type="button"
          className={styles.groupToggle}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          <GroupIcon aria-hidden="true" />
          <span>{title}</span>
          <ChevronDown aria-hidden="true" className={styles.groupChevron} />
        </button>
        {action}
      </div>
      <div id={id} className={styles.groupItems} hidden={!open}>
        {children}
      </div>
    </div>
  );
}

export default function DemoSidebar({
  onNavigate,
  onSearch,
  onExit,
  searchShortcut,
}: {
  onNavigate: () => void;
  onSearch: () => void;
  onExit: () => void;
  searchShortcut?: string;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { preferences, updatePreferences } = useDesktop();
  const current = demoSlug(location.pathname);
  const go = (slug: DemoSlug): void => {
    void navigate({ to: "/demo/$page", params: { page: slug } });
    onNavigate();
  };
  const item = (slug: DemoSlug, label: string, Icon: Icon, trailing?: string) => (
    <NavItem key={slug} icon={<Icon />} active={current === slug} trailing={trailing} onClick={() => go(slug)}>
      {label}
    </NavItem>
  );
  const dark = preferences?.theme === "dark";

  return (
    <div className={styles.root}>
      <Menu>
        <MenuTrigger asChild>
          <button type="button" className={styles.workspace}>
            <NorthstarMark />
            <span className={styles.workspaceName}>{ACCOUNT.workspace}</span>
            <ChevronDown aria-hidden="true" className={styles.workspaceChevron} />
          </button>
        </MenuTrigger>
        <MenuContent align="start" className={styles.menu}>
          <MenuLabel>Workspaces</MenuLabel>
          <MenuItem icon={<NorthstarMark />} onSelect={() => go("overview")}>
            {ACCOUNT.workspace}
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<ArrowLeft />} onSelect={onExit}>
            Back to app
          </MenuItem>
        </MenuContent>
      </Menu>

      <SidebarSearch shortcut={searchShortcut} onOpen={onSearch} />

      <div className={styles.scroll}>
        <nav className={styles.nav} aria-label="Demo navigation">
          {MAIN.map(([slug, label, Icon, count]) => item(slug, label, Icon, count))}
        </nav>

        <Group title="Workspace" icon={Briefcase}>
          {WORKSPACE.map(([slug, label, Icon]) => item(slug, label, Icon))}
        </Group>

        <Group
          title="Active projects"
          icon={Layers}
          action={
            <button
              type="button"
              className={styles.groupAction}
              aria-label="All projects"
              onClick={() => go("projects")}
            >
              <ArrowUpRight aria-hidden="true" />
            </button>
          }
        >
          {ACTIVE_PROJECTS.map(([name, Icon, tone]) => (
            <NavItem
              key={name}
              icon={<Icon style={{ color: toneColor(tone) }} />}
              className={styles.toned}
              trailing={`${PROJECTS.find((project) => project.name === name)?.progress ?? 0}%`}
              onClick={() => go("projects")}
            >
              {name}
            </NavItem>
          ))}
        </Group>

        <Group title="Pinned" icon={Pin}>
          {PINNED.map((id) => (
            <NavItem
              key={id}
              icon={<Mark company={id} size={16} />}
              className={styles.toned}
              onClick={() => go("customers")}
            >
              {COMPANIES[id].name}
            </NavItem>
          ))}
        </Group>
      </div>

      <button type="button" className={styles.card} onClick={() => go("billing")}>
        <span className={styles.cardRow}>
          <span className={styles.cardTitle}>Seats</span>
          <ChevronRight aria-hidden="true" />
        </span>
        <span className={styles.cardBody}>
          {SEATS.used} of {SEATS.total} used
        </span>
        <span
          className={styles.bar}
          role="progressbar"
          aria-label="Seats"
          aria-valuemin={0}
          aria-valuemax={SEATS.total}
          aria-valuenow={SEATS.used}
        >
          <span style={{ transform: `scaleX(${SEATS.used / SEATS.total})` }} />
        </span>
      </button>

      <div className={account.footer}>
        <Menu>
          <MenuTrigger asChild>
            <button type="button" className={account.profile} aria-label={`${ACCOUNT.name} menu`}>
              <Avatar name={ACCOUNT.name} size="sm" />
              <span className={account.text}>
                <span className={account.name}>{ACCOUNT.name}</span>
                <span className={account.detail}>{ACCOUNT.email}</span>
              </span>
              <ChevronsUpDown aria-hidden="true" className={account.chevron} />
            </button>
          </MenuTrigger>
          <MenuContent side="top" align="start" className={account.menu}>
            <MenuItem icon={<User />} onSelect={() => go("settings")}>
              Profile
            </MenuItem>
            <MenuItem
              icon={dark ? <Sun /> : <Moon />}
              onSelect={() => void updatePreferences({ theme: dark ? "light" : "dark" })}
            >
              {dark ? "Light mode" : "Dark mode"}
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon={<ArrowLeft />} onSelect={onExit}>
              Back to app
            </MenuItem>
            <MenuItem icon={<LogOut />} onSelect={() => notify.info("Signing out is not part of the demo.")}>
              Sign out
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </div>
  );
}
