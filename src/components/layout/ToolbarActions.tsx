import Clipboard from "lucide-react/dist/esm/icons/clipboard.mjs";
import Ellipsis from "lucide-react/dist/esm/icons/ellipsis.mjs";
import House from "lucide-react/dist/esm/icons/house.mjs";
import Info from "lucide-react/dist/esm/icons/info.mjs";
import PanelLeft from "lucide-react/dist/esm/icons/panel-left.mjs";
import PanelRight from "lucide-react/dist/esm/icons/panel-right.mjs";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw.mjs";
import RotateCw from "lucide-react/dist/esm/icons/rotate-cw.mjs";
import ScrollText from "lucide-react/dist/esm/icons/scroll-text.mjs";
import Search from "lucide-react/dist/esm/icons/search.mjs";
import Settings2 from "lucide-react/dist/esm/icons/settings-2.mjs";
import Upload from "lucide-react/dist/esm/icons/upload.mjs";

import { useShortcutLabel } from "@/actions/workspace-actions";
import { Button } from "@/components/arc/button/button";
import { TextMorph } from "@/components/arc/text-morph/text-morph";
import { Hint } from "@/components/common/Hint";
import { IconButton } from "@/components/common/IconButton";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/common/Menu";
import { ToolbarSlotTarget } from "@/components/layout/ToolbarSlots";
import { COMMANDS, commandAvailable, type CommandId } from "@/shared/commands";
import type { UpdateState } from "@/shared/desktop-api";

import styles from "./ToolbarActions.module.css";

const NAVIGATION = [
  ["commandPalette", Search],
  ["workspace", House],
  ["settings", Settings2],
  ["toggleSidebar", PanelLeft],
  ["toggleDetails", PanelRight],
] as const;

interface Props {
  platform: string;
  pageTitle: string;
  leadingToggle: boolean;
  detailsOpen: boolean;
  executeCommand: (id: CommandId) => void;
  packaged: boolean;
  pendingAction: string | null;
  updateState: UpdateState;
  /** The page puts its own controls in the header: its title morphs between pages, and Share and More give way. */
  pageControls?: boolean;
}

export default function ToolbarActions({
  platform,
  pageTitle,
  leadingToggle,
  detailsOpen,
  executeCommand,
  packaged,
  pendingAction,
  updateState,
  pageControls = false,
}: Props) {
  const shortcutLabel = useShortcutLabel();
  const shortcut = (id: CommandId) => shortcutLabel(id, platform === "macos");
  const busy = pendingAction !== null;
  return (
    <header
      id="app-toolbar"
      className={styles.toolbar}
      data-leading-toggle={leadingToggle}
      data-details-open={detailsOpen}
      data-page-controls={pageControls}
    >
      {pageControls ? (
        <TextMorph className={styles.title}>{pageTitle}</TextMorph>
      ) : (
        <span className={styles.title}>{pageTitle}</span>
      )}
      <div className={styles.dragSpace} data-drag-region aria-hidden="true" />
      {pageControls ? (
        <ToolbarSlotTarget slot="actions" className={styles.actions} />
      ) : (
        <div className={styles.actions}>
          {commandAvailable("share", packaged) ? (
            <Hint label="Share" shortcut={shortcut("share")} side="bottom">
              <Button type="button" variant="secondary" size="sm" onClick={() => executeCommand("share")}>
                <Upload aria-hidden="true" className={styles.shareIcon} />
                Share
              </Button>
            </Hint>
          ) : null}
          <Menu>
            <Hint label="More actions" side="bottom">
              <MenuTrigger asChild>
                <IconButton label="More actions">
                  <Ellipsis aria-hidden="true" />
                </IconButton>
              </MenuTrigger>
            </Hint>
            <MenuContent align="end">
              {NAVIGATION.map(([id, Icon]) => (
                <MenuItem key={id} icon={<Icon />} shortcut={shortcut(id)} onSelect={() => executeCommand(id)}>
                  {COMMANDS[id].label}
                </MenuItem>
              ))}
              <MenuSeparator />
              <MenuItem
                icon={<RefreshCw />}
                shortcut={shortcut("checkUpdates")}
                disabled={busy || updateState.status === "checking" || updateState.status === "downloading"}
                onSelect={() => executeCommand("checkUpdates")}
              >
                {COMMANDS.checkUpdates.label}
              </MenuItem>
              <MenuItem
                icon={<Clipboard />}
                shortcut={shortcut("copyDiagnostics")}
                disabled={busy}
                onSelect={() => executeCommand("copyDiagnostics")}
              >
                {COMMANDS.copyDiagnostics.label}
              </MenuItem>
              <MenuItem
                icon={<ScrollText />}
                shortcut={shortcut("openLogs")}
                disabled={busy}
                onSelect={() => executeCommand("openLogs")}
              >
                {COMMANDS.openLogs.label}
              </MenuItem>
              <MenuSeparator />
              {commandAvailable("reload", packaged) ? (
                <MenuItem icon={<RotateCw />} shortcut={shortcut("reload")} onSelect={() => executeCommand("reload")}>
                  {COMMANDS.reload.label}
                </MenuItem>
              ) : null}
              <MenuItem icon={<Info />} shortcut={shortcut("about")} onSelect={() => executeCommand("about")}>
                {COMMANDS.about.label}
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
      )}
    </header>
  );
}
