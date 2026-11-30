import type { ReactElement } from "react";

import { Button } from "@/components/arc/button/button";
import { Dialog, DialogContent } from "@/components/arc/dialog/dialog";
import { useDialogReturnFocus } from "@/hooks/useDialogReturnFocus";

import { DialogActions } from "./DialogActions";

/**
 * A question with Cancel and one confirming answer. Focus returns to the control that opened it,
 * as for a dialog opened by a trigger.
 */
export function ConfirmDialog({
  id,
  "data-id": dataId,
  open,
  title,
  description,
  cancelLabel = "Cancel",
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = false,
  busy = false,
  busyLabel,
}: {
  /** For a dialog that exists once in the app. */
  id?: string;
  /** For a dialog that each repeated owner has. */
  "data-id"?: string;
  open: boolean;
  title: string;
  description: string;
  cancelLabel?: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
  /** While true the confirming answer ignores presses and keeps focus. Its visible label stays, so the button keeps its width; `busyLabel` is what assistive technology hears. */
  busy?: boolean;
  busyLabel?: string;
}): ReactElement {
  const focus = useDialogReturnFocus();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent {...focus} id={id} data-id={dataId} role="alertdialog" title={title} description={description}>
        <DialogActions>
          <Button size="sm" variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            size="sm"
            variant={destructive ? "danger" : "primary"}
            loading={busy}
            aria-label={busy && busyLabel ? busyLabel : undefined}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
