import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import DeferredSurface from "@/components/common/DeferredSurface";
import type { PaletteCommand } from "@/components/layout/CommandPalette";
import type { ActionResult } from "@/hooks/useAsyncAction";
import {
  AboutDialog as AboutModule,
  CommandPalette as PaletteModule,
  ShareDialog as ShareModule,
} from "@/routes/lazy-modules";
import { RELOAD_DESCRIPTION } from "@/shared/interruptions";

const AboutDialog = AboutModule.Component;
const ShareDialog = ShareModule.Component;
const CommandPalette = PaletteModule.Component;
interface Props {
  shareOpen: boolean;
  setShareOpen: (open: boolean) => void;
  aboutOpen: boolean;
  setAboutOpen: (open: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  reloadOpen: boolean;
  setReloadOpen: (open: boolean) => void;
  paletteCommands: PaletteCommand[];
  pendingAction: string | null;
  runAction: (id: string, action: () => Promise<unknown>, success?: string) => Promise<ActionResult<unknown>>;
}
export default function WorkspaceDialogs({
  shareOpen,
  setShareOpen,
  aboutOpen,
  setAboutOpen,
  paletteOpen,
  setPaletteOpen,
  reloadOpen,
  setReloadOpen,
  paletteCommands,
  pendingAction,
  runAction,
}: Props) {
  return (
    <>
      <DeferredSurface active={aboutOpen}>
        <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
      </DeferredSurface>
      <DeferredSurface active={paletteOpen}>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={paletteCommands} />
      </DeferredSurface>
      <DeferredSurface active={shareOpen}>
        <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      </DeferredSurface>
      <ConfirmDialog
        id="reload-workspace-dialog"
        open={reloadOpen}
        title="Reload this workspace?"
        description={RELOAD_DESCRIPTION}
        confirmLabel="Reload workspace"
        destructive
        busy={pendingAction === "reload"}
        busyLabel="Reloading…"
        onConfirm={() =>
          void runAction("reload", () => window.desktop.diagnostics.reload()).then((result) => {
            if (result.status === "success") setReloadOpen(false);
          })
        }
        onCancel={() => setReloadOpen(false)}
      />
    </>
  );
}
