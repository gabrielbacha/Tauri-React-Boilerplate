import CircleStop from "lucide-react/dist/esm/icons/circle-stop.mjs";
import Copy from "lucide-react/dist/esm/icons/copy.mjs";
import File from "lucide-react/dist/esm/icons/file.mjs";
import GitCompare from "lucide-react/dist/esm/icons/git-compare.mjs";
import MoreHorizontal from "lucide-react/dist/esm/icons/more-horizontal.mjs";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw.mjs";
import X from "lucide-react/dist/esm/icons/x.mjs";
import { useRef, useState, type ReactElement } from "react";

import { Badge, type BadgeTone } from "@/components/arc/badge/badge";
import { Input } from "@/components/arc/input/input";
import { Progress } from "@/components/arc/progress/progress";
import { Hint } from "@/components/common/Hint";
import { IconButton } from "@/components/common/IconButton";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/common/Menu";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import type { BackgroundTask } from "@/shared/desktop-api";
import { isActiveTask } from "@/shared/tasks";
import { notify } from "@/utils/notify";

import styles from "./TaskRow.module.css";

const STATUS_TONES: Partial<Record<BackgroundTask["status"], BadgeTone>> = {
  completed: "success",
  failed: "danger",
  running: "info",
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[index]}`;
};

export function TaskRow({ task }: { task: BackgroundTask }): ReactElement {
  const [compare, setCompare] = useState(false);
  const [expected, setExpected] = useState("");
  const compareField = useRef<HTMLInputElement>(null);
  // Set when the menu opens the comparison, so focus goes to its field instead of back to the menu button.
  const focusCompare = useRef(false);
  const { runAction, isRunning: pending } = useAsyncAction();
  const act = async (action: () => Promise<unknown>): Promise<void> => {
    await runAction(task.id, action, {
      onError: () => {
        notify.error("Unable to update that task. Try again.");
      },
    });
  };
  const running = isActiveTask(task);
  const name = task.result?.fileName ?? task.title.replace(/^Hash /, "");
  const percent = Math.round(task.progress * 100);
  const verdict = !expected
    ? ""
    : !/^[0-9a-f]{64}$/i.test(expected.trim())
      ? "Enter 64 hexadecimal characters."
      : expected.trim().toLowerCase() === task.result?.sha256
        ? "Digests match"
        : "Digests do not match";
  return (
    <article id={`task-${task.id}`} className={styles.row} aria-busy={pending}>
      <div className={styles.icon}>
        <File aria-hidden="true" />
      </div>
      <div className={styles.body}>
        <div className={styles.top}>
          <div className={styles.text}>
            <h3>{name}</h3>
            <p>
              {task.message}
              {task.result ? ` · ${formatBytes(task.result.size)}` : ""}
            </p>
          </div>
          <Badge size="sm" tone={STATUS_TONES[task.status] ?? "neutral"} className={styles.status}>
            {task.status}
          </Badge>
          <Menu>
            <Hint label="Task actions" side="top">
              <MenuTrigger asChild>
                <IconButton label={`Actions for ${name}`}>
                  <MoreHorizontal aria-hidden="true" />
                </IconButton>
              </MenuTrigger>
            </Hint>
            <MenuContent
              align="end"
              onCloseAutoFocus={(event) => {
                if (!focusCompare.current) return;
                focusCompare.current = false;
                event.preventDefault();
                compareField.current?.focus();
              }}
            >
              {task.result ? (
                <>
                  <MenuItem
                    icon={<Copy />}
                    disabled={pending}
                    onSelect={() =>
                      void act(async () => {
                        await window.desktop.tasks.copyDigest(task.id);
                        notify.success("SHA-256 copied");
                      })
                    }
                  >
                    Copy SHA-256
                  </MenuItem>
                  <MenuItem
                    icon={<GitCompare />}
                    onSelect={() => {
                      focusCompare.current = !compare;
                      setCompare(!compare);
                    }}
                  >
                    {compare ? "Hide digest comparison" : "Compare digest"}
                  </MenuItem>
                </>
              ) : null}
              {task.canCancel ? (
                <MenuItem
                  icon={<CircleStop />}
                  disabled={pending}
                  onSelect={() => void act(() => window.desktop.tasks.cancel(task.id))}
                >
                  Cancel
                </MenuItem>
              ) : null}
              {task.canRetry ? (
                <MenuItem
                  icon={<RefreshCw />}
                  disabled={pending}
                  onSelect={() => void act(() => window.desktop.tasks.retry(task.id))}
                >
                  Retry
                </MenuItem>
              ) : null}
              {!task.canCancel ? (
                <MenuItem
                  icon={<X />}
                  disabled={pending}
                  onSelect={() => void act(() => window.desktop.tasks.dismiss(task.id))}
                >
                  Dismiss
                </MenuItem>
              ) : null}
            </MenuContent>
          </Menu>
        </div>

        {running ? (
          <Progress className={styles.progress} value={percent} label={`Hash progress for ${name}`} showValue />
        ) : null}
        {task.result ? <code className={styles.digest}>{task.result.sha256}</code> : null}
        {compare && task.result ? (
          <div className={styles.compare}>
            <Input
              ref={compareField}
              label="Expected SHA-256"
              value={expected}
              onChange={(event) => setExpected(event.target.value)}
              maxLength={256}
              description="Paste a 64-character SHA-256 digest."
            />
            {/* A live region, mounted empty with the field, so each new verdict is announced. */}
            <p role="status" className={styles.verdict}>
              {verdict}
            </p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
