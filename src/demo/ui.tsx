import { useNavigate } from "@tanstack/react-router";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down.mjs";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right.mjs";
import TrendingDown from "lucide-react/dist/esm/icons/trending-down.mjs";
import TrendingUp from "lucide-react/dist/esm/icons/trending-up.mjs";
import type { CSSProperties, ReactNode } from "react";

import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { Button } from "@/components/arc/button/button";
import { NotificationCenter, type NotificationItem } from "@/components/arc/notification-center/notification-center";
import { SearchField } from "@/components/arc/search-field/search-field";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Sparkline } from "@/components/arc/sparkline/sparkline";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/common/Menu";
import { ToolbarPortal } from "@/components/layout/ToolbarSlots";

import {
  COMPANIES,
  NOTIFICATIONS,
  type CompanyId,
  type Health,
  type MarkShape,
  type ProjectStatus,
  type StatData,
  type Tone,
} from "./data";
import type { DemoSlug } from "./demo-route";

import styles from "./ui.module.css";

export { styles as ui };

export const toneColor = (tone: Tone): string => `var(--tone-${tone})`;

export function useDemoNavigate(): (slug: DemoSlug) => void {
  const navigate = useNavigate();
  return (slug) => void navigate({ to: "/demo/$page", params: { page: slug } });
}

// The bell keeps its read state across pages, since each page mounts its own copy.
let notifications: NotificationItem[] = NOTIFICATIONS;

/**
 * A demo page: its header controls move into the window header (the bell always sits last), `below` becomes the
 * header's second row, and the content gets the demo's page padding and section gap.
 */
export function DemoFrame({
  actions,
  below,
  children,
  className,
}: {
  actions?: ReactNode;
  below?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <>
      <ToolbarPortal slot="actions">
        {actions ? <span className={styles.actions}>{actions}</span> : null}
        <span className={styles.bell}>
          <NotificationCenter
            notifications={notifications}
            onReadChange={(item, read) => {
              notifications = notifications.map((entry) => (entry.id === item.id ? { ...entry, read } : entry));
            }}
            onDismiss={(item) => {
              notifications = notifications.filter((entry) => entry.id !== item.id);
            }}
          />
        </span>
      </ToolbarPortal>
      {below ? (
        <ToolbarPortal slot="below">
          <div className={styles.below}>{below}</div>
        </ToolbarPortal>
      ) : null}
      <div className={[styles.page, className].filter(Boolean).join(" ")}>{children}</div>
    </>
  );
}

/** A section: a Geist title with optional count and meta text, actions at the right, then its content. */
export function Section({
  title,
  count,
  meta,
  actions,
  children,
  className,
}: {
  title: string;
  count?: number;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={[styles.section, className].filter(Boolean).join(" ")}>
      <header className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {count === undefined ? null : <span className={styles.sectionCount}>{count}</span>}
        {meta ? <span className={styles.sectionMeta}>{meta}</span> : null}
        {actions ? <span className={styles.sectionActions}>{actions}</span> : null}
      </header>
      {children}
    </section>
  );
}

/** Two columns: `wide` gives the first one about five eighths of the width, as the demo's chart row does. */
export function Columns({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <div className={styles.columns} data-wide={wide}>
      {children}
    </div>
  );
}

export function StatGrid({ stats }: { stats: StatData[] }) {
  return (
    <dl className={styles.stats}>
      {stats.map((stat) => (
        <div key={stat.label} className={styles.stat}>
          <dt className={styles.statLabel}>{stat.label}</dt>
          <dd className={styles.statValue}>
            <AnimatedCounter value={stat.value} prefix={stat.prefix} suffix={stat.suffix} decimals={stat.decimals} />
          </dd>
          <dd className={styles.statDelta} data-good={stat.good}>
            {stat.trend === "up" ? <TrendingUp aria-hidden="true" /> : <TrendingDown aria-hidden="true" />}
            {stat.delta}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const SHAPES: Record<MarkShape, ReactNode> = {
  quarter: <path d="M12 4a8 8 0 1 0 8 8h-8Z" />,
  bars: (
    <>
      <rect x="4" y="5" width="16" height="3.2" rx="1" />
      <rect x="4" y="10.4" width="11" height="3.2" rx="1" />
      <rect x="4" y="15.8" width="6" height="3.2" rx="1" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" opacity=".45" />
    </>
  ),
  diamond: <path d="M12 3.5 20.5 12 12 20.5 3.5 12Z" />,
  triangle: <path d="M12 4 20.5 19.5h-17Z" />,
  ring: (
    <path d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Zm0 4.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" fillRule="evenodd" />
  ),
};

/** A company's small logo: a plain shape in the text colour, as the demo draws them. */
export function Mark({ company, size = 20 }: { company: CompanyId; size?: number }) {
  const { shape } = COMPANIES[company];
  return (
    <span className={styles.mark} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor">
        {SHAPES[shape]}
      </svg>
    </span>
  );
}

/** A company cell: mark, name and a muted second line. */
export function CompanyCell({ company, detail }: { company: CompanyId; detail?: ReactNode }) {
  return (
    <span className={styles.company}>
      <Mark company={company} />
      <span className={styles.companyText}>
        <span className={styles.companyName}>{COMPANIES[company].name}</span>
        {detail ? <span className={styles.muted}>{detail}</span> : null}
      </span>
    </span>
  );
}

const STATUS_TONE: Record<ProjectStatus, string> = {
  Shipped: "var(--tone-green)",
  "In review": "var(--tone-amber)",
  "In progress": "var(--tone-sky)",
  Planned: "var(--text-muted)",
};

/** A project's status glyph: a ring that fills with its progress. */
export function StatusGlyph({ status, progress }: { status: ProjectStatus; progress: number }) {
  const turn = status === "Shipped" ? 1 : status === "Planned" ? 0 : Math.max(0.25, progress / 100);
  const angle = turn * 2 * Math.PI;
  const x = 8 + 4 * Math.sin(angle);
  const y = 8 - 4 * Math.cos(angle);
  return (
    <svg className={styles.glyph} viewBox="0 0 16 16" style={{ color: STATUS_TONE[status] }} aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="6.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={status === "Planned" ? "2 2" : undefined}
      />
      {turn >= 1 ? (
        <circle cx="8" cy="8" r="4" fill="currentColor" />
      ) : turn > 0 ? (
        <path d={`M8 8V4A4 4 0 ${turn > 0.5 ? 1 : 0} 1 ${x} ${y}Z`} fill="currentColor" />
      ) : null}
    </svg>
  );
}

export function Progress({ value, width = 72 }: { value: number; width?: number | string }) {
  return (
    <span
      className={styles.progress}
      style={{ width, "--progress": value / 100 } as CSSProperties}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <span />
    </span>
  );
}

/** A quiet text link with a chevron, such as "All projects". */
export function SectionLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={styles.link} onClick={onClick}>
      {children}
      <ChevronRight aria-hidden="true" />
    </button>
  );
}

export const money = (value: number): string => `$${value.toLocaleString("en-US")}`;
export const compactMoney = (value: number): string =>
  value >= 1000 ? `$${(value / 1000).toFixed(value >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : `$${value}`;

/** The header row's search field: the label stays for assistive technology, the placeholder shows. */
export function DemoSearch({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <span className={styles.search}>
      <SearchField label={label} placeholder="Filter" value={value} onValueChange={onValueChange} />
    </span>
  );
}

/** Segmented tabs, with an optional muted count after each label. */
export function Tabs<T extends string>({
  label,
  options,
  value,
  onValueChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onValueChange: (value: T) => void;
}) {
  return (
    <SegmentedControl
      label={label}
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      options={options.map((option) => ({
        value: option.value,
        label: option.label,
        accessory: option.count === undefined ? undefined : <span className={styles.tabCount}>{option.count}</span>,
      }))}
    />
  );
}

/** A small button that opens a one-choice menu, such as "All plans". */
export function FilterMenu<T extends string>({
  label,
  options,
  value,
  onValueChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onValueChange: (value: T) => void;
}) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button type="button" variant="secondary" size="sm" aria-label={label}>
          {options.find((option) => option.value === value)?.label}
          <ChevronDown aria-hidden="true" className={styles.buttonIcon} />
        </Button>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuRadioGroup value={value} onValueChange={(next) => onValueChange(next as T)}>
          {options.map((option) => (
            <MenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

const HEALTH_TONE: Record<Health, string> = {
  Healthy: "var(--success)",
  Watch: "var(--warning)",
  "At risk": "var(--danger)",
};

export function HealthLabel({ health }: { health: Health }) {
  return (
    <span className={styles.health}>
      <span className={styles.dot} style={{ background: HEALTH_TONE[health] }} aria-hidden="true" />
      {health}
    </span>
  );
}

/** A labelled setting: name and hint on the left, its control on the right, between hairlines. */
export function SettingRow({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.setting}>
      <div className={styles.settingText}>
        <span className={styles.settingLabel}>{label}</span>
        {hint ? <span className={styles.settingHint}>{hint}</span> : null}
      </div>
      <div className={styles.settingControl}>{children}</div>
    </div>
  );
}

/** A sparkline sized for a table cell. Arc's sparkline fills its box and carries a caption, so the box sets the size and the caption is kept for assistive technology only. */
export function TableSparkline({
  data,
  label,
  tone = "success",
}: {
  data: number[];
  label: string;
  tone?: "accent" | "success" | "warning" | "danger";
}) {
  return (
    <span className={styles.spark}>
      <Sparkline data={data} label={label} width={96} height={24} tone={tone} />
    </span>
  );
}

/** A filter that matches every word of the query, in any order. */
export const matches = (query: string, ...fields: string[]): boolean => {
  const text = fields.join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
};
