import { motion, useTransform, type MotionValue } from "motion/react";
import type { ReactNode } from "react";

import { Badge, type BadgeTone } from "@/components/arc/badge/badge";
import { Progress } from "@/components/arc/progress/progress";
import { useOptionalScratchpadState } from "@/context/ScratchpadContext";
import type { BackgroundTask } from "@/shared/desktop-api";
import { isActiveTask, isCompletedTask } from "@/shared/tasks";
import { TEXT_LIMITS } from "@/shared/text-policy";
import { textStats } from "@/shared/text-stats";
import { absoluteTime, relativeTime } from "@/utils/time";

import { useTasks } from "../../context/DesktopContext";
import type { usePanelWidth } from "../../hooks/usePanelWidth";
import PanelResizeHandle from "./PanelResizeHandle";

import styles from "./DetailsPanel.module.css";

const number = new Intl.NumberFormat();

/**
 * The inspector beside the Overview: the open document, what it holds, and the work running in the background.
 *
 * Docked, its space in the row opens and closes in one step and the sheet slides over that space; as an overlay
 * (narrow windows), the whole panel fades and moves 8px. Both move only `transform` and `opacity`, set on the element
 * itself, so a frame of the animation needs no layout and no restyle of what is inside.
 */
export default function DetailsPanel({
  open,
  onClose,
  progress,
  size,
  overlay,
  obscured = false,
}: {
  open: boolean;
  /** The narrow-window overlay, as the `max-width: 1099px` rules in DetailsPanel.module.css. */
  overlay: boolean;
  obscured?: boolean;
  onClose: () => void;
  progress: MotionValue<number>;
  size: ReturnType<typeof usePanelWidth>;
}) {
  const scratchpad = useOptionalScratchpadState();
  const tasks = useTasks();
  const slide = useTransform(progress, (value) => `${(1 - value) * 100}%`);
  const nudge = useTransform(progress, (value) => (1 - value) * 8);

  return (
    <>
      <motion.button
        type="button"
        className={styles.backdrop}
        aria-label="Close details panel"
        aria-hidden={!open || obscured}
        tabIndex={-1}
        data-open={open}
        style={{ opacity: progress }}
        onClick={onClose}
      />
      <motion.aside
        id="app-details"
        style={
          {
            "--details-width": `${size.width}px`,
            ...(overlay ? { opacity: progress, x: nudge } : {}),
          } as React.ComponentProps<typeof motion.aside>["style"]
        }
        className={styles.panel}
        data-open={open}
        aria-hidden={!open || obscured}
        inert={!open || obscured ? true : undefined}
        aria-label="Details"
      >
        <PanelResizeHandle
          label="Resize details"
          controls="app-details"
          edge="left"
          {...size}
          id="details-resize-handle"
          variable={{ name: "--details-width", on: "#app-details" }}
          onCommit={size.commit}
          onReset={size.reset}
        />
        <motion.div className={styles.inner} style={overlay ? undefined : { opacity: progress, x: slide }}>
          <div className={styles.header} data-drag-region>
            <h2>Details</h2>
          </div>

          <div className={styles.scroll}>
            {scratchpad ? <DocumentDetails {...scratchpad} /> : null}
            <TaskDetails tasks={tasks} />
          </div>
        </motion.div>
      </motion.aside>
    </>
  );
}

function DocumentDetails({
  title,
  draft,
  dirty,
  document,
}: NonNullable<ReturnType<typeof useOptionalScratchpadState>>) {
  const stats = textStats(draft);
  const status: { label: string; tone: BadgeTone } = dirty
    ? { label: "Unsaved changes", tone: "warning" }
    : document
      ? { label: "Saved", tone: "success" }
      : { label: "Not saved yet", tone: "neutral" };
  return (
    <>
      <PanelSection title="Document">
        <div className={styles.documentTitle}>
          <p>{title.trim() || "Untitled"}</p>
          <Badge tone={status.tone} size="sm">
            {status.label}
          </Badge>
        </div>
        {document ? (
          <>
            <DetailRow label="Created" value={<Time iso={document.createdAt} />} />
            <DetailRow label="Last saved" value={<Time iso={document.updatedAt} />} />
            <DetailRow label="Revision" value={number.format(document.revision)} />
          </>
        ) : (
          <p className={styles.empty}>Save the document to keep it on this device.</p>
        )}
      </PanelSection>

      <PanelSection title="Content">
        <DetailRow label="Words" value={number.format(stats.words)} />
        <DetailRow
          label="Characters"
          value={`${number.format(stats.characters)} of ${number.format(TEXT_LIMITS.maxTextUnits)}`}
        />
        <DetailRow label="Lines" value={number.format(stats.lines)} />
        <DetailRow label="Size" value={`${formatBytes(stats.bytes)} of ${formatBytes(TEXT_LIMITS.maxTextBytes)}`} />
        <DetailRow label="Reading time" value={stats.readingMinutes ? `${stats.readingMinutes} min` : "—"} />
      </PanelSection>
    </>
  );
}

function TaskDetails({ tasks }: { tasks: BackgroundTask[] }) {
  const active = tasks.filter(isActiveTask);
  const completed = tasks.filter(isCompletedTask).length;
  const failed = tasks.filter((task) => task.status === "failed" || task.status === "interrupted").length;
  return (
    <PanelSection title="Background tasks">
      {active.length ? (
        <ul className={styles.tasks}>
          {active.map((task) => (
            <li key={task.id}>
              <span className={styles.taskTitle}>{task.title}</span>
              {task.status === "queued" ? (
                <span className={styles.taskMeta}>Waiting to start</span>
              ) : (
                <Progress
                  value={task.progress ?? 0}
                  label={task.message || task.title}
                  showValue={task.progress != null}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>Nothing is running.</p>
      )}
      {completed || failed ? (
        <>
          <DetailRow label="Finished" value={number.format(completed)} />
          {failed ? <DetailRow label="Failed or stopped" value={number.format(failed)} /> : null}
        </>
      ) : null}
    </PanelSection>
  );
}

function Time({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} title={absoluteTime(iso)}>
      {relativeTime(iso)}
    </time>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${number.format(bytes)} B`;
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(bytes / 1000)} KB`;
}

function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={styles.row}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
