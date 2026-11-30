import { useState } from "react";

import { Button } from "@/components/arc/button/button";
import { Dialog, DialogContent } from "@/components/arc/dialog/dialog";
import { DialogActions } from "@/components/common/DialogActions";
import { useDesktop } from "@/context/DesktopContext";
import { notify } from "@/utils/notify";

export default function UpdateDialog() {
  const { updateState } = useDesktop();
  const [restarting, setRestarting] = useState(false);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const version = updateState.status === "ready" ? updateState.version : null;
  const open = Boolean(version && version !== dismissedVersion);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !restarting && setDismissedVersion(version)}>
      <DialogContent
        title="Update ready"
        description={`Version ${version} has been downloaded and can be installed now.`}
        onEscapeKeyDown={(event) => restarting && event.preventDefault()}
        onPointerDownOutside={(event) => restarting && event.preventDefault()}
      >
        <DialogActions>
          <Button variant="secondary" disabled={restarting} onClick={() => setDismissedVersion(version)}>
            Later
          </Button>
          <Button
            loading={restarting}
            onClick={() => {
              setRestarting(true);
              void window.desktop.updates
                .restart()
                .then(() => setDismissedVersion(version))
                .catch(() => notify.error("Unable to restart for the update. Try again."))
                .finally(() => setRestarting(false));
            }}
          >
            {restarting ? "Restarting…" : "Restart to update"}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
