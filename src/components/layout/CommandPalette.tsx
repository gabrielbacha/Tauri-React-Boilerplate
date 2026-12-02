import * as DialogPrimitive from "@radix-ui/react-dialog";
import Search from "lucide-react/dist/esm/icons/search.mjs";
import { useId, useRef, useState, type ReactNode } from "react";

import { useDialogReturnFocus } from "@/hooks/useDialogReturnFocus";
import { notify } from "@/utils/notify";

import styles from "./CommandPalette.module.css";
import arc from "@/components/arc/dialog/dialog.module.css";

export interface PaletteCommand {
  id: string;
  label: string;
  keywords?: string;
  shortcut?: string;
  /** A line of context after the label, cut to the space left. */
  detail?: string;
  /** The heading it is listed under. Groups show in the order their first command comes; commands without one go under
   *  "Commands". With no group anywhere, the list has no headings. */
  group?: string;
  /** Shown only once something is typed, and at most `SEARCH_ONLY_LIMIT` of them: for long lists of items to find. */
  searchOnly?: boolean;
  run: () => void | Promise<unknown>;
}

const OTHER = "Commands";
export const SEARCH_ONLY_LIMIT = 8;

export function filterCommands(commands: PaletteCommand[], query: string): PaletteCommand[] {
  const terms = query.trim().toLowerCase().split(/\s+/);
  let searchOnly = 0;
  return commands.filter((command) => {
    if (command.searchOnly && (!query.trim() || searchOnly >= SEARCH_ONLY_LIMIT)) return false;
    const match = terms.every((term) => `${command.label} ${command.keywords ?? ""}`.toLowerCase().includes(term));
    if (match && command.searchOnly) searchOnly += 1;
    return match;
  });
}

/** The results under their headings, keeping the order they came in. */
function grouped(results: PaletteCommand[]): { title: string; commands: PaletteCommand[] }[] {
  const groups = new Map<string, PaletteCommand[]>();
  for (const command of results) {
    const title = command.group ?? OTHER;
    groups.set(title, [...(groups.get(title) ?? []), command]);
  }
  return [...groups].map(([title, commands]) => ({ title, commands }));
}

export default function CommandPalette({
  open,
  onOpenChange,
  commands,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: PaletteCommand[];
}) {
  const returnFocus = useDialogReturnFocus();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const pending = useRef<PaletteCommand | null>(null);
  const groupId = useId();
  const groups = grouped(filterCommands(commands, query));
  const headed = commands.some((command) => command.group);
  // Arrow keys move through the results in the order they're shown.
  const results = groups.flatMap((group) => group.commands);
  const selected = results[Math.min(index, Math.max(0, results.length - 1))];
  const select = (command: PaletteCommand): void => {
    pending.current = command;
    onOpenChange(false);
  };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={`${arc.overlay} ${arc.keyframes}`} />
        <DialogPrimitive.Content
          className={`${arc.content} ${arc.keyframes} ${styles.palette}`}
          onOpenAutoFocus={() => {
            returnFocus.onOpenAutoFocus();
            setQuery("");
            setIndex(0);
          }}
          onCloseAutoFocus={(event) => {
            returnFocus.onCloseAutoFocus(event);
            const command = pending.current;
            pending.current = null;
            // Let the dialog finish restoring focus before commands navigate or open another overlay.
            if (command)
              window.setTimeout(() => {
                void Promise.resolve()
                  .then(() => command.run())
                  .catch(() => notify.error("Unable to run that command. Try again."));
              }, 0);
          }}
        >
          <DialogPrimitive.Title className="visually-hidden">Commands</DialogPrimitive.Title>
          <DialogPrimitive.Description className="visually-hidden">
            Search actions. Use arrow keys to choose and Enter to run.
          </DialogPrimitive.Description>
          <div className={styles.search}>
            <Search aria-hidden="true" className={styles.searchIcon} />
            <input
              autoComplete="off"
              spellCheck={false}
              role="combobox"
              aria-label="Search commands"
              aria-autocomplete="list"
              aria-expanded={true}
              aria-controls="command-results"
              aria-activedescendant={selected ? `command-${selected.id}` : undefined}
              value={query}
              placeholder="Search commands"
              onChange={(event) => {
                setQuery(event.target.value);
                setIndex(0);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const next = results.length
                    ? (index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length
                    : 0;
                  setIndex(next);
                  document.getElementById(`command-${results[next]?.id}`)?.scrollIntoView({ block: "nearest" });
                } else if (event.key === "Enter" && selected) {
                  event.preventDefault();
                  select(selected);
                }
              }}
            />
          </div>
          <p role="status" className="visually-hidden">
            {query ? (results.length ? `${results.length} matching commands` : "No matching commands") : ""}
          </p>
          <div id="command-results" role="listbox" aria-label="Commands" className={styles.results}>
            {groups.map((group, position) => {
              const options = group.commands.map((command) => (
                <button
                  key={command.id}
                  id={`command-${command.id}`}
                  type="button"
                  role="option"
                  aria-selected={command === selected}
                  tabIndex={-1}
                  className={styles.option}
                  onClick={() => select(command)}
                >
                  <span className={styles.label}>{command.label}</span>
                  {command.detail ? <span className={styles.detail}>{command.detail}</span> : null}
                  {command.shortcut ? <kbd>{command.shortcut}</kbd> : null}
                </button>
              ));
              if (!headed) return options;
              // Ids from useId and the position, never the title: a title with spaces would name several ids.
              const heading = `${groupId}-${position}`;
              return (
                <Group key={group.title} id={heading} title={group.title}>
                  {options}
                </Group>
              );
            })}
            {!results.length ? <p className={styles.empty}>No matching commands</p> : null}
          </div>
          <div className={styles.footer}>
            ↑↓ Navigate <span>↵ Run</span>
            <span>Esc Close</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className={styles.group}>
        {title}
      </p>
      {children}
    </div>
  );
}
