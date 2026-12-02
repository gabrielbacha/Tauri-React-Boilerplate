import { useState, type ReactNode } from "react";

import { Button } from "@/components/arc/button/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/arc/dialog/dialog";
import { PRODUCT_NAME } from "@/shared/bindings";
import { KNOWN_DESTINATIONS } from "@/shared/known-destinations";
import { notify } from "@/utils/notify";

import { useDesktop } from "../../context/DesktopContext";
import { useDialogReturnFocus } from "../../hooks/useDialogReturnFocus";

import styles from "./AboutDialog.module.css";

export default function AboutDialog({
  children,
  open: controlledOpen,
  onOpenChange,
}: {
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const returnFocus = useDialogReturnFocus();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const { appInfo } = useDesktop();
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {children ? <DialogTrigger asChild>{children}</DialogTrigger> : null}
      <DialogContent
        {...returnFocus}
        title={appInfo?.name ?? PRODUCT_NAME}
        description={appInfo?.description || undefined}
      >
        <div className={styles.body}>
          <dl className={styles.facts}>
            <div>
              <dt>Version</dt>
              <dd>{appInfo?.version ?? "—"}</dd>
            </div>
            <div>
              <dt>Runtime</dt>
              <dd>{appInfo ? `${appInfo.platform} ${appInfo.arch}` : "—"}</dd>
            </div>
            {appInfo?.supportEmail ? (
              <div>
                <dt>Support</dt>
                <dd>
                  <a href={`mailto:${appInfo.supportEmail}`}>{appInfo.supportEmail}</a>
                </dd>
              </div>
            ) : null}
          </dl>
          <div className={styles.links}>
            {KNOWN_DESTINATIONS.map((id) => (
              <Button
                size="sm"
                key={id}

                variant="secondary"
                onClick={() =>
                  void window.desktop.links
                    .openKnownDestination(id)
                    .catch(() => notify.error("Unable to open that page. Try again."))
                }
              >
                {id[0].toUpperCase() + id.slice(1)}
              </Button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
