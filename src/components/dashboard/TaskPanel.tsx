import type { ReactElement } from "react";

import { Button } from "@/components/arc/button/button";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import DemoPanel from "@/components/dashboard/DemoPanel";
import { TaskRow } from "@/components/dashboard/TaskRow";
import type { BackgroundTask } from "@/shared/desktop-api";
import { isCompletedTask } from "@/shared/tasks";

import styles from "./TaskPanel.module.css";
import dashboard from "@/components/dashboard/Dashboard.module.css";

export default function TaskPanel({
  tasks,
  pending,
  run,
}: {
  tasks: BackgroundTask[];
  pending: boolean;
  run: (action: () => Promise<unknown>) => Promise<void>;
}): ReactElement {
  return (
    <DemoPanel
      title="Files & background tasks"
      description="Calculate a SHA-256 digest locally. Files stay on your device."
      wide
    >
      <div className={dashboard.actions}>
        <Button size="sm" disabled={pending} onClick={() => void run(() => window.desktop.tasks.startFileHash())}>
          Choose file to hash
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={pending || !tasks.some(isCompletedTask)}
          onClick={() => void run(() => window.desktop.tasks.clearCompleted())}
        >
          Clear completed
        </Button>
        <span className={dashboard.note}>
          {tasks.length} retained · {tasks.filter((task) => task.canCancel).length} active
        </span>
      </div>
      {tasks.length ? (
        <div className={styles.feed} aria-label="File task activity">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No file tasks yet"
          description="Choose a file to see progress, cancellation, and digest comparison here."
        />
      )}
      <p className={dashboard.note}>
        Jobs and recent results survive app restarts. Interrupted safe jobs restart from the beginning. With permission,
        completed tasks notify you while this window is unfocused.
      </p>
    </DemoPanel>
  );
}
