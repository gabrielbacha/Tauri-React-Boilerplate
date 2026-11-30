import { useLayoutEffect, useEffect, useRef, useState } from "react";

import type { CommandGroup } from "@/shared/bindings";
import {
  COMMANDS,
  COMMAND_IDS,
  commandAvailable,
  bindingLabel,
  effectiveBinding,
  keyEventBinding,
  type CommandId,
} from "@/shared/commands";
import { errorMessage } from "@/shared/errors";

import { useDesktop } from "../../context/DesktopContext";
import { Alert } from "../arc/alert/alert";
import { Button } from "../arc/button/button";
import { ShortcutKbd } from "../arc/shortcut-recorder/shortcut-recorder";
import { ConfirmDialog } from "../common/ConfirmDialog";

import arcInput from "../arc/input/input.module.css";
import settings from "../settings/Settings.module.css";
import styles from "./ShortcutSettings.module.css";

/** The order of the command groups on the page. */
const GROUPS: CommandGroup[] = ["Workspace", "Documents", "Appearance", "Application", "Development"];

export default function ShortcutSettings() {
  const { preferences, appInfo } = useDesktop();
  const [query, setQuery] = useState("");
  const [recording, setRecording] = useState<CommandId | null>(null);
  const [candidate, setCandidate] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const alive = useRef(true);
  const busy = useRef(false);
  const attempt = useRef(0);
  const returnFocus = useRef<CommandId | null>(null);
  const buttons = useRef<Partial<Record<CommandId, HTMLButtonElement | null>>>({});
  const cancelButton = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    // The binding button unmounts while recording, so focus moves to Cancel instead of falling to the page.
    if (recording) {
      cancelButton.current?.focus();
      return;
    }
    if (returnFocus.current) {
      buttons.current[returnFocus.current]?.focus();
      returnFocus.current = null;
    }
  }, [recording]);
  const mac = window.desktop.window.platform === "macos";
  const invalidateAttempt = (): void => {
    attempt.current++;
  };
  const stop = (): void => {
    invalidateAttempt();
    setRecording(null);
    setCandidate(null);
    void window.desktop.shortcuts.record(false).catch(() => {});
  };
  useEffect(() => {
    alive.current = true;
    const blur = (): void => stop();
    window.addEventListener("blur", blur);
    return () => {
      alive.current = false;
      invalidateAttempt();
      window.removeEventListener("blur", blur);
      void window.desktop.shortcuts.record(false).catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (!recording) return;
    const capture = (event: KeyboardEvent): void => {
      if (event.key === "Tab" && !event.metaKey && !event.ctrlKey && !event.altKey) return;
      if (
        candidate &&
        (event.key === "Enter" || event.key === " ") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.target instanceof HTMLButtonElement
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat || event.isComposing) return;
      if (event.key === "Escape") {
        stop();
        return;
      }
      if (["Meta", "Control", "Alt", "Shift"].includes(event.key)) return;
      try {
        setCandidate(keyEventBinding(event, mac));
        setError("");
      } catch (caught) {
        setError(errorMessage(caught, "Unsupported shortcut."));
      }
    };
    window.addEventListener("keydown", capture, true);
    return () => window.removeEventListener("keydown", capture, true);
  }, [recording, mac, candidate]);
  async function edit(id: CommandId): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    const started = ++attempt.current;
    setError("");
    try {
      await window.desktop.shortcuts.record(true);
      if (!alive.current || started !== attempt.current) {
        await window.desktop.shortcuts.record(false);
        return;
      }
      returnFocus.current = id;
      setCandidate(null);
      setRecording(id);
    } catch {
      setError("Unable to record. Focus the app and try again.");
    } finally {
      busy.current = false;
    }
  }
  async function save(action: () => Promise<unknown>): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      await action();
      if (alive.current) stop();
    } catch (caught) {
      if (alive.current) setError(errorMessage(caught, "Unable to save the shortcut. Try again."));
    } finally {
      busy.current = false;
      if (alive.current) setSaving(false);
    }
  }
  const ids = COMMAND_IDS.filter((id) => commandAvailable(id, appInfo?.packaged ?? false)).filter((id) => {
    const binding = effectiveBinding(id, preferences?.shortcuts);
    return `${COMMANDS[id].label} ${COMMANDS[id].group} ${binding ?? "not set"} ${bindingLabel(binding, mac)}`
      .toLowerCase()
      .includes(query.toLowerCase().trim());
  });
  return (
    <div id="setting-keyboard-shortcuts">
      <div className={styles.searchRow}>
        <input
          className={arcInput.input}
          aria-label="Search keyboard shortcuts"
          placeholder="Search commands or keys"
          value={query}
          disabled={!!recording}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button size="sm" variant="secondary" disabled={!!recording} onClick={() => setConfirmReset(true)}>
          Reset all shortcuts
        </Button>
      </div>
      <p className={styles.help}>
        Click a shortcut, then press the keys you want. Escape cancels. Keys for editing text and system shortcuts can't
        be used.
      </p>
      {error ? <Alert tone="danger" title={error} className={styles.error} /> : null}
      {GROUPS.map((group) => [group, ids.filter((id) => COMMANDS[id].group === group)] as const)
        .filter(([, groupIds]) => groupIds.length > 0)
        .map(([group, groupIds]) => (
          <section key={group} className={settings.section} aria-label={group}>
            <header className={settings.sectionHeader}>
              <div className={settings.sectionText}>
                <h2>{group}</h2>
              </div>
            </header>
            <div className={settings.rows}>
              {groupIds.map((id) => (
                <div key={id} className={styles.row} role="group" aria-label={COMMANDS[id].label}>
                  <div className={styles.text}>
                    <h3>{COMMANDS[id].label}</h3>
                  </div>
                  {recording === id ? (
                    <div className={styles.edit}>
                      <span role="status" aria-atomic="true">
                        {candidate ? bindingLabel(candidate, mac) : "Press a key combination…"}
                      </span>
                      <Button
                        size="sm"
                        disabled={!candidate || saving}
                        onClick={() => candidate && void save(() => window.desktop.shortcuts.set(id, candidate))}
                      >
                        Save shortcut
                      </Button>
                      <Button size="sm" variant="ghost" ref={cancelButton} loading={saving} onClick={stop}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className={styles.edit}>
                      <Button
                        size="sm"
                        variant="ghost"
                        className={styles.binding}
                        disabled={!!recording || saving}
                        ref={(element) => {
                          buttons.current[id] = element;
                        }}
                        aria-label={`${COMMANDS[id].label}: ${bindingLabel(effectiveBinding(id, preferences?.shortcuts), mac) || "Not set"}. Edit shortcut`}
                        onClick={() => void edit(id)}
                      >
                        <ShortcutKbd size="sm">
                          {bindingLabel(effectiveBinding(id, preferences?.shortcuts), mac) || "Not set"}
                        </ShortcutKbd>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!!recording || saving || !effectiveBinding(id, preferences?.shortcuts)}
                        onClick={() => void save(() => window.desktop.shortcuts.set(id, null))}
                      >
                        Clear
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!!recording || saving || preferences?.shortcuts?.[id] === undefined}
                        onClick={() => void save(() => window.desktop.shortcuts.reset(id))}
                      >
                        Reset
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      <p role="status" className={ids.length ? "visually-hidden" : undefined}>
        {ids.length ? "" : "No matching shortcuts."}
      </p>
      <ConfirmDialog
        id="reset-shortcuts-dialog"
        open={confirmReset}
        title="Reset all shortcuts?"
        description="Every command goes back to its default keys, and commands you cleared get their keys back."
        confirmLabel="Reset shortcuts"
        destructive
        busy={saving}
        busyLabel="Resetting…"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() =>
          void save(() => window.desktop.shortcuts.reset()).then(() => {
            if (alive.current) setConfirmReset(false);
          })
        }
      />
    </div>
  );
}
