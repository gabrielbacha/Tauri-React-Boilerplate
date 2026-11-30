import { createContext, use, useCallback, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Places in the window header that a page can fill with its own controls: `actions` at the right of the title and
 * `below` as a second header row. BaseLayout renders the targets; a page renders `<ToolbarPortal slot="…">`.
 */
export type ToolbarSlot = "actions" | "below";
type Targets = Record<ToolbarSlot, HTMLElement | null>;
type Register = (slot: ToolbarSlot, element: HTMLElement | null) => void;

// Two contexts, so a target's ref callback depends only on the stable `register` and runs once per mount.
const TargetsContext = createContext<Targets>({ actions: null, below: null });
const RegisterContext = createContext<Register | null>(null);

export function ToolbarSlotsProvider({ children }: { children: ReactNode }) {
  const [targets, setTargets] = useState<Targets>({ actions: null, below: null });
  const register = useCallback<Register>(
    (slot, element) => setTargets((current) => (current[slot] === element ? current : { ...current, [slot]: element })),
    [],
  );
  return (
    <RegisterContext value={register}>
      <TargetsContext value={targets}>{children}</TargetsContext>
    </RegisterContext>
  );
}

/** The element a page's controls are moved into. Empty, it takes no space. */
export function ToolbarSlotTarget({ slot, className }: { slot: ToolbarSlot; className?: string }) {
  const register = use(RegisterContext);
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      register?.(slot, element);
      return () => register?.(slot, null);
    },
    [register, slot],
  );
  return <div ref={ref} className={className} data-toolbar-slot={slot} />;
}

export function ToolbarPortal({ slot, children }: { slot: ToolbarSlot; children: ReactNode }) {
  const target = use(TargetsContext)[slot];
  return target ? createPortal(children, target) : null;
}
