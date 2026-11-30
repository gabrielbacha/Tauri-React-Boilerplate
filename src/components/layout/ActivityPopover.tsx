import { useRouter } from "@tanstack/react-router";
import Bell from "lucide-react/dist/esm/icons/bell.mjs";
import CheckCircle2 from "lucide-react/dist/esm/icons/check-circle-2.mjs";
import Workflow from "lucide-react/dist/esm/icons/workflow.mjs";
import { useState, type ReactElement } from "react";

import { Button } from "@/components/arc/button/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/arc/popover/popover";
import { Hint } from "@/components/common/Hint";
import { IconButton } from "@/components/common/IconButton";
import { useDesktop, useTasks } from "@/context/DesktopContext";
import { isActiveTask } from "@/shared/tasks";
import { notify } from "@/utils/notify";

import styles from "./ActivityPopover.module.css";

/** The popover lists this many running tasks; a last row counts the rest and opens the task list. */
const VISIBLE_TASKS = 3;

export default function ActivityPopover(): ReactElement {
  const { permissions, updateState } = useDesktop();
  const tasks = useTasks();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [requestingNotifications, setRequestingNotifications] = useState(false);
  const activeTasks = tasks.filter(isActiveTask);
  const hiddenTasks = activeTasks.length - VISIBLE_TASKS;
  const notificationPermission = permissions.find((permission) => permission.capability === "notifications");
  const notificationsBlocked = notificationPermission?.decision === "denied";
  const hasAttention = activeTasks.length > 0 || updateState.status === "ready";

  const openPermissions = (): void => {
    setOpen(false);
    void router.navigate({ to: "/settings", search: { section: "permissions" } });
  };
  const permissionsAction = { label: "Open Permissions", onClick: openPermissions };

  const showTasks = (): void => {
    setOpen(false);
    void router.navigate({ to: "/" }).then(() => {
      document.getElementById(`task-${activeTasks[VISIBLE_TASKS]?.id}`)?.scrollIntoView({ block: "start" });
    });
  };

  const enableNotifications = async (): Promise<void> => {
    setRequestingNotifications(true);
    try {
      const status = await window.desktop.permissions.request("notifications");
      if (status.decision === "session" || status.decision === "always") {
        void new Notification("Notifications are ready", {
          body: "Background work can now notify you when it finishes.",
        });
        notify.success("Notifications enabled");
      } else {
        notify.info("Notifications are off. You can allow them in Permissions settings.", permissionsAction);
      }
    } catch {
      notify.error("Unable to request notification access. Allow it in Permissions settings.", permissionsAction);
    } finally {
      setRequestingNotifications(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Hint label="Activity" side="bottom">
        <PopoverTrigger asChild>
          <IconButton label={hasAttention ? "Activity, needs attention" : "Activity"}>
            <Bell aria-hidden="true" />
            {hasAttention ? <span className={styles.dot} aria-hidden="true" /> : null}
          </IconButton>
        </PopoverTrigger>
      </Hint>
      <PopoverContent align="end" side="bottom" className={styles.popover} aria-labelledby="activity-heading">
        <div className={styles.heading}>
          <h2 id="activity-heading">Activity</h2>
          <p>Background tasks and updates</p>
        </div>
        <ul className={styles.list}>
          {activeTasks.length ? (
            activeTasks.slice(0, VISIBLE_TASKS).map((task) => (
              <li key={task.id} className={styles.item}>
                <Workflow aria-hidden="true" />
                <div className={styles.text}>
                  <p className={styles.title}>{task.title.replace(/^Hash /, "")}</p>
                  <p>
                    {Math.round(task.progress * 100)}% · {task.message}
                  </p>
                </div>
              </li>
            ))
          ) : (
            <li className={styles.item}>
              <CheckCircle2 aria-hidden="true" />
              <div className={styles.text}>
                <p className={styles.title}>No active work</p>
                <p>Background tasks will appear here.</p>
              </div>
            </li>
          )}
          {hiddenTasks > 0 ? (
            <li className={styles.more}>
              <Button size="sm" type="button" variant="ghost" className={styles.action} onClick={showTasks}>
                {hiddenTasks === 1 ? "1 more task" : `${hiddenTasks} more tasks`}
              </Button>
            </li>
          ) : null}
          {updateState.status === "ready" ? (
            <li className={styles.item}>
              <span className={styles.indicator} aria-hidden="true" />
              <div className={styles.text}>
                <p className={styles.title}>Update ready</p>
                <p>Version {updateState.version} can be installed.</p>
              </div>
            </li>
          ) : null}
        </ul>
        {notificationsBlocked ? (
          // Once access is denied the system does not ask again, so the action goes where it can be changed.
          <Button size="sm" type="button" variant="ghost" className={styles.action} onClick={openPermissions}>
            Allow notifications in Permissions
          </Button>
        ) : notificationPermission?.decision === "prompt" ? (
          <Button
            size="sm"
            type="button"
            variant="ghost"
            className={styles.action}
            loading={requestingNotifications}
            onClick={() => void enableNotifications()}
          >
            Enable desktop notifications
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
