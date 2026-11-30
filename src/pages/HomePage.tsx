import Ellipsis from "lucide-react/dist/esm/icons/ellipsis.mjs";
import FileDown from "lucide-react/dist/esm/icons/file-down.mjs";
import FileUp from "lucide-react/dist/esm/icons/file-up.mjs";
import Trash2 from "lucide-react/dist/esm/icons/trash-2.mjs";
import { useState, type ReactNode } from "react";

import { COMMANDS, type CommandId } from "@/shared/commands";
import { KNOWN_DESTINATIONS } from "@/shared/known-destinations";
import { APP_ROUTES } from "@/shared/routes";
import { notify } from "@/utils/notify";

import { useShortcutLabel } from "../actions/workspace-actions";
import { Alert } from "../components/arc/alert/alert";
import { Button } from "../components/arc/button/button";
import { Input } from "../components/arc/input/input";
import { Textarea } from "../components/arc/textarea/textarea";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { Hint } from "../components/common/Hint";
import { IconButton } from "../components/common/IconButton";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "../components/common/Menu";
import { SelectMenu } from "../components/common/SelectMenu";
import DemoPanel from "../components/dashboard/DemoPanel";
import TaskPanel from "../components/dashboard/TaskPanel";
import SettingsControls from "../components/layout/SettingsControls";
import { useCommands } from "../context/CommandsContext";
import { useTasks, useDesktop } from "../context/DesktopContext";
import { useScratchpad } from "../context/ScratchpadContext";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { textWithinLimits } from "../shared/text-policy";

import dashboard from "../components/dashboard/Dashboard.module.css";
import styles from "./HomePage.module.css";

export default function HomePage() {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [titleError, setTitleError] = useState("");
  const [contentError, setContentError] = useState("");
  const tasks = useTasks();
  const { appInfo } = useDesktop();
  const {
    draft,
    dirty,
    setDraft,
    saveDraft,
    importText,
    exportText,
    title,
    setTitle,
    documents,
    document,
    selectDocument,
    deleteDocument,
    busy,
    pendingAction,
    conflict,
    reloadSaved,
    saveAsNew,
    discardDraft,
    loadMore,
    hasMore,
    statusLabel,
    listError,
    refreshDocuments,
  } = useScratchpad();
  const command = useCommands();
  const shortcutLabel = useShortcutLabel();
  const { runAction, isRunning: pending } = useAsyncAction();
  const run = async (action: () => Promise<unknown>): Promise<void> => {
    await runAction(
      "dashboard",
      async () => {
        try {
          return await action();
        } catch (caught) {
          throw caught instanceof Error ? caught : new Error("Unable to complete that action. Try again.");
        }
      },
      {
        onError: (failure) => {
          notify.error(failure.message);
        },
      },
    );
  };
  const commandButton = (id: CommandId): ReactNode => (
    <Hint
      key={id}
      label={COMMANDS[id].label}
      shortcut={shortcutLabel(id, window.desktop.window.platform === "macos")}
      side="top"
    >
      <Button size="sm" variant="secondary" onClick={() => command(id)}>
        {COMMANDS[id].label}
      </Button>
    </Hint>
  );
  return (
    <div className={styles.page}>
      {/* The toolbar shows the page title, as in Arc's demo; the heading stays for assistive technology. */}
      <h1 className="visually-hidden">{APP_ROUTES.home.label}</h1>
      <div className={styles.grid}>
        <DemoPanel title="Saved documents" description="Write a document, import one, or export it to a file.">
          <div className={dashboard.actions}>
            <SelectMenu
              data-id="saved-documents-select"
              label="Saved documents"
              value={document?.id ?? ""}
              onValueChange={(value) => {
                if (!busy) void selectDocument(value || null);
              }}
              options={[
                { value: "", label: "Untitled (not saved)" },
                ...(document && !documents.some((item) => item.id === document.id)
                  ? [{ value: document.id, label: document.title }]
                  : []),
                ...documents.map((item) => ({ value: item.id, label: item.title })),
              ]}
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={busy && pendingAction !== "select"}
              loading={pendingAction === "select"}
              onClick={() => void selectDocument(null)}
            >
              New document
            </Button>
            <Menu>
              <Hint label="More document actions" side="top">
                <MenuTrigger asChild>
                  <IconButton label="More document actions" disabled={busy}>
                    <Ellipsis aria-hidden="true" />
                  </IconButton>
                </MenuTrigger>
              </Hint>
              <MenuContent align="start">
                <MenuItem icon={<FileDown />} onSelect={() => void importText()}>
                  Import document…
                </MenuItem>
                <MenuItem icon={<FileUp />} onSelect={() => void exportText()}>
                  Export document…
                </MenuItem>
                <MenuSeparator />
                <MenuItem icon={<Trash2 />} destructive disabled={!document} onSelect={() => setDeleteOpen(true)}>
                  Delete document…
                </MenuItem>
              </MenuContent>
            </Menu>
          </div>
          {hasMore && (
            <Button
              size="sm"
              variant="secondary"
              loading={pendingAction === "loadMore"}
              onClick={() => void loadMore()}
            >
              Load more documents
            </Button>
          )}
          <div className={styles.editor}>
            {/* Read-only rather than disabled while a save runs, so the field keeps keyboard focus. */}
            <Input
              id="document-title"
              label="Title"
              description="Up to 255 characters"
              error={titleError || undefined}
              value={title}
              readOnly={busy}
              onChange={(event) => {
                if (textWithinLimits(event.target.value, true)) {
                  setTitle(event.target.value);
                  setTitleError("");
                } else setTitleError("Shorten the title to 255 characters or fewer.");
              }}
            />
            <Textarea
              label="Content"
              description="Up to 10,000 characters (40 KB)"
              error={contentError || undefined}
              aria-describedby="draft-storage-hint"
              readOnly={busy}
              className={styles.draft}
              value={draft}
              rows={6}
              placeholder="Start writing"
              onChange={(event) => {
                if (textWithinLimits(event.target.value)) {
                  setDraft(event.target.value);
                  setContentError("");
                } else setContentError("Shorten the content to 10,000 characters (40 KB) or fewer.");
              }}
            />
          </div>
          {listError && (
            <Alert tone="warning" title={listError} className={styles.alert}>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => void refreshDocuments()}>
                Retry list
              </Button>
            </Alert>
          )}
          {conflict && (
            <Alert
              tone="warning"
              title="This document changed or was deleted in another window. Your edits are kept."
              className={styles.alert}
            >
              <span className={dashboard.actions}>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={pendingAction === "reload"}
                  onClick={() => void reloadSaved()}
                >
                  Reload saved version
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={pendingAction === "saveAsNew"}
                  onClick={() => void saveAsNew()}
                >
                  Save as a new document
                </Button>
              </span>
            </Alert>
          )}
          <ConfirmDialog
            data-id="delete-document-dialog"
            open={deleteOpen}
            title="Delete saved document?"
            description="This removes the saved document from all windows. Unsaved edits in this window will also be discarded."
            confirmLabel="Delete document"
            destructive
            busy={pendingAction === "delete"}
            onCancel={() => setDeleteOpen(false)}
            onConfirm={() => {
              void deleteDocument().then(() => setDeleteOpen(false));
            }}
          />
          <div className={dashboard.actions}>
            <Button
              size="sm"
              loading={pendingAction === "save"}
              disabled={pendingAction !== "save" && (busy || (!dirty && Boolean(document)))}
              onClick={() => {
                void saveDraft();
              }}
            >
              Save document
            </Button>
            {/* Always rendered, so the row never moves when typing starts. */}
            <Button size="sm" variant="ghost" disabled={busy || !dirty} onClick={discardDraft}>
              Discard edits
            </Button>
            <span className={styles.status} role="status">
              {statusLabel}
            </span>
          </div>
          <p id="draft-storage-hint" className={dashboard.note}>
            Save keeps this document on this device across restarts. Export writes a separate file.
          </p>
        </DemoPanel>
        <DemoPanel title="Appearance & workspace" description="Changes apply immediately and preferences persist.">
          <SettingsControls section="appearance" embedded />
          <div className={dashboard.actions}>
            {(["toggleSidebar", "toggleDetails", "shortcuts"] as const).map(commandButton)}
          </div>
        </DemoPanel>
        <TaskPanel tasks={tasks} pending={pending} run={run} />
        <DemoPanel title="Permissions" description="Application consent and system access are separate.">
          <SettingsControls section="permissions" embedded />
        </DemoPanel>
        <DemoPanel
          title="Sharing & app information"
          description="Preview your document and completed hashes before copying a summary."
        >
          <div className={dashboard.actions}>
            {commandButton("share")}
            {commandButton("about")}
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  await window.desktop.sharing.copyWorkspaceSummary({ draft });
                  notify.success("Workspace summary copied");
                })
              }
            >
              Copy workspace summary
            </Button>
          </div>
          <h3 className={dashboard.subheading}>Project links</h3>
          <div className={dashboard.actions}>
            {KNOWN_DESTINATIONS.map((id) => (
              <Button
                size="sm"
                key={id}

                variant="ghost"
                disabled={pending}
                onClick={() => void run(() => window.desktop.links.openKnownDestination(id))}
              >
                {id[0].toUpperCase() + id.slice(1)}
              </Button>
            ))}
          </div>
          <p className={dashboard.note}>Links open configured HTTPS destinations in your browser.</p>
        </DemoPanel>
        <DemoPanel title="Software updates" description="Check for a release and follow its download status.">
          <SettingsControls section="updates" embedded />
          <p className={dashboard.note}>Updates require a packaged application with a configured release feed.</p>
        </DemoPanel>
        <DemoPanel
          title="Diagnostics & recovery"
          description="Inspect the running application and manage its local preferences."
        >
          <SettingsControls section="advanced" embedded />
        </DemoPanel>
        <DemoPanel
          title="Native integration"
          description="Window controls, native menus, file dialogs, and deep links."
          wide
        >
          <div className={dashboard.actions}>
            <Button size="sm" variant="secondary" onClick={() => void run(() => window.desktop.window.minimize())}>
              Minimize window
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void run(() => window.desktop.window.toggleMaximize())}
            >
              Toggle maximize
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void run(() => window.desktop.window.close())}>
              Close window
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void run(() => window.desktop.window.quit())}>
              Quit app
            </Button>
            {commandButton("settings")}
          </div>
          <p className={dashboard.note}>
            Quit and recovery actions protect unsaved work. Use the native application menus for the same commands and
            your customized shortcuts.
          </p>
          <h3 className={dashboard.subheading}>Deep-link examples</h3>
          <code className={dashboard.link}>{appInfo?.protocol}://open/home</code>
          <code className={dashboard.link}>{appInfo?.protocol}://open/settings</code>
          {tasks[0] ? (
            <code className={dashboard.link}>
              {appInfo?.protocol}://open/tasks/{tasks[0].id}
            </code>
          ) : null}
          <p className={dashboard.note}>
            Open these from outside the app after protocol registration. Task links work only while that task is
            retained.
          </p>
        </DemoPanel>
      </div>
    </div>
  );
}
