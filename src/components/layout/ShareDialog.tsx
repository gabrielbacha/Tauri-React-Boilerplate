import { useState } from "react";

import { Button } from "@/components/arc/button/button";
import { Dialog, DialogContent } from "@/components/arc/dialog/dialog";
import { DialogActions } from "@/components/common/DialogActions";
import { useDesktop, useTasks } from "@/context/DesktopContext";
import { useScratchpad } from "@/context/ScratchpadContext";
import { useDialogReturnFocus } from "@/hooks/useDialogReturnFocus";
import { isCompletedTask } from "@/shared/tasks";
import { notify } from "@/utils/notify";

import styles from "./ShareDialog.module.css";

export default function ShareDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const returnFocus = useDialogReturnFocus();
  const { draft } = useScratchpad();
  const { appInfo } = useDesktop();
  const tasks = useTasks();
  const [busy, setBusy] = useState(false);
  const summary = [
    `${appInfo?.name ?? "Workspace"} ${appInfo?.version ?? ""}`,
    draft,
    ...tasks
      .filter((task) => isCompletedTask(task) && task.result)
      .map((task) => `${task.result!.fileName}: ${task.result!.sha256}`),
  ].join("\n\n");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        {...returnFocus}
        title="Share workspace"
        description="Copy the open document and completed hashes to your clipboard."
      >
        <pre className={styles.summary}>{summary}</pre>
        <DialogActions>
          <Button
            loading={busy}
            onClick={() => {
              setBusy(true);
              void window.desktop.sharing
                .copyWorkspaceSummary({ draft })
                .then(() => notify.success("Workspace summary copied"))
                .catch(() => notify.error("Unable to copy the summary. Try again."))
                .finally(() => setBusy(false));
            }}
          >
            {busy ? "Copying…" : "Copy workspace summary"}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
