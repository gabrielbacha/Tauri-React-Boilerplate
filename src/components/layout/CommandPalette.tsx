import * as DialogPrimitive from "@radix-ui/react-dialog";
import Search from "lucide-react/dist/esm/icons/search.mjs";
import { useRef, useState } from "react";

import { useDialogReturnFocus } from "@/hooks/useDialogReturnFocus";
import { notify } from "@/utils/notify";

import styles from "./CommandPalette.module.css";
import arc from "@/components/arc/dialog/dialog.module.css";

export interface PaletteCommand {
  id: string;
  label: string;
  keywords?: string;
  shortcut?: string;
  run: () => void | Promise<unknown>;
}
export function filterCommands(commands: PaletteCommand[], query: string): PaletteCommand[] {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return commands.filter((command) =>
    terms.every((term) => `${command.label} ${command.keywords ?? ""}`.toLowerCase().includes(term)),
  );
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
  const results = filterCommands(commands, query);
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
            {results.map((command) => (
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
                <span>{command.label}</span>
                {command.shortcut ? <kbd>{command.shortcut}</kbd> : null}
              </button>
            ))}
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
