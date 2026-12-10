"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, SmilePlus, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import styles from "./reactions.module.css";

/**
 * A reaction bar for comments, posts, and release notes. Each pill shows one reaction and how many people chose it; the viewer's own reactions carry the accent.
 * Tapping a pill adds or removes the viewer's reaction, and the add button opens a compact picker that grows from it. Use it for quick acknowledgement;
 * when people need to say something specific, give them a reply field instead.
 * Fork (MOTION.md): pills press with a CSS scale and otherwise appear, leave and recount at once (no pop, impulse, digit roll,
 * blur, layout glide or height spring); the picker opens like popover in CSS and its highlight is a CSS background. No motion code.
 */
export interface ReactionOption { id: string; label: string; icon: LucideIcon }
export interface Reaction { id: string; count: number; reacted: boolean }
export interface ReactionsProps {
  /** Every reaction the picker offers, in picker order. */
  options: ReactionOption[];
  /** Controlled reactions. Pills keep this order, and a reaction whose count reaches zero leaves the bar. */
  value?: Reaction[];
  defaultValue?: Reaction[];
  /** Called with the next reactions and the change that produced them. */
  onValueChange?: (next: Reaction[], change: { id: string; reacted: boolean }) => void;
  /** Accessible name for the bar. */
  label?: string;
  className?: string;
}

/** The tray of every option. The hovered or focused option is highlighted, and a caption names it, so an icon never has to explain itself. */
function Picker({ options, reacted, onPick }: { options: ReactionOption[]; reacted: Set<string>; onPick: (id: string) => void }) {
  const [focusIndex, setFocusIndex] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const active = Math.min(hovered ?? focusIndex, options.length - 1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const count = options.length;
    const next = event.key in steps ? (focusIndex + steps[event.key]! + count) % count : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    setHovered(null);
    setFocusIndex(next);
    buttons.current[next]?.focus();
  }

  const option = options[active];
  const chosen = option ? reacted.has(option.id) : false;
  return <>
    <div className={styles.options} role="toolbar" aria-label="Reactions" aria-orientation="horizontal" onKeyDown={onKeyDown} onPointerLeave={() => setHovered(null)}>
      {options.map((item, index) => {
        const Icon = item.icon;
        const lit = index === active;
        return <button key={item.id} ref={node => { buttons.current[index] = node; }} type="button" className={styles.option} data-active={lit || undefined} aria-label={item.label} aria-pressed={reacted.has(item.id)} tabIndex={index === focusIndex ? 0 : -1}
          onFocus={() => setFocusIndex(index)} onPointerMove={event => { if (event.pointerType === "mouse" && hovered !== index) setHovered(index); }} onClick={() => onPick(item.id)}>
          <span className={styles.optionIcon}><Icon size={20} strokeWidth={1.75} aria-hidden="true" /></span>
        </button>;
      })}
    </div>
    <div className={styles.caption} aria-hidden="true">
      {option && <span className={styles.captionText}>{chosen && <Check size={12} strokeWidth={2} />}{option.label}</span>}
    </div>
  </>;
}

export function Reactions({ options, value, defaultValue = [], onValueChange, label = "Reactions", className }: ReactionsProps) {
  const [own, setOwn] = useState(defaultValue);
  const list = value ?? own;
  const [announcement, setAnnouncement] = useState("");
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const refocus = useRef<string | null>(null);
  const byId = new Map(options.map(option => [option.id, option]));
  const shown = list.filter(reaction => reaction.count > 0 && byId.has(reaction.id));
  const reacted = new Set(shown.filter(reaction => reaction.reacted).map(reaction => reaction.id));

  // A pill that leaves while focused hands focus to its neighbour, or to the add button, so keyboard users never fall back to the page.
  useLayoutEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    const next = target === "add" ? trigger.current : bar.current?.querySelector<HTMLElement>(`[data-reaction="${CSS.escape(target)}"]`);
    next?.focus();
  });

  function toggle(id: string) {
    const option = byId.get(id);
    if (!option) return;
    const current = shown.find(reaction => reaction.id === id);
    const add = !current?.reacted;
    const count = Math.max(0, (current?.count ?? 0) + (add ? 1 : -1));
    const next = current ? list.map(reaction => reaction.id === id ? { ...reaction, count, reacted: add } : reaction).filter(reaction => reaction.count > 0) : [...list.filter(reaction => reaction.id !== id), { id, count: 1, reacted: true }];
    if (count === 0) {
      const pill = bar.current?.querySelector(`[data-reaction="${CSS.escape(id)}"]`);
      if (pill && pill === document.activeElement) {
        const index = shown.findIndex(reaction => reaction.id === id);
        refocus.current = shown[index + 1]?.id ?? shown[index - 1]?.id ?? "add";
      }
    }
    if (value === undefined) setOwn(next);
    setAnnouncement(add ? `Added ${option.label}. ${count} ${count === 1 ? "reaction" : "reactions"}.` : count ? `Removed ${option.label}. ${count} ${count === 1 ? "reaction" : "reactions"}.` : `Removed ${option.label}.`);
    onValueChange?.(next, { id, reacted: add });
  }

  function pick(id: string) {
    setOpen(false);
    trigger.current?.focus();
    toggle(id);
  }

  return <div className={[styles.root, className].filter(Boolean).join(" ")}>
    <div ref={bar} className={styles.bar} role="group" aria-label={label}>
      {shown.map(reaction => {
        const option = byId.get(reaction.id)!;
        const Icon = option.icon;
        const noun = reaction.count === 1 ? "reaction" : "reactions";
        return <button key={reaction.id} type="button" className={styles.pill} data-reaction={reaction.id} aria-pressed={reaction.reacted}
          aria-label={`${option.label}, ${reaction.count} ${noun}${reaction.reacted ? ", including yours" : ""}`} onClick={() => toggle(reaction.id)}>
          <span className={styles.icon} aria-hidden="true"><Icon size={16} strokeWidth={1.75} /></span>
          <span className={styles.count} aria-hidden="true">{reaction.count}</span>
          <span className={styles.tip} aria-hidden="true">{option.label}</span>
        </button>;
      })}
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        {/* The add button anchors the picker, so it answers a press with colour and never scales. */}
        <PopoverPrimitive.Trigger asChild>
          <button ref={trigger} type="button" className={styles.add} aria-label="Add reaction">
            <span className={styles.addIcon} aria-hidden="true">{open ? <X size={16} strokeWidth={1.75} /> : <SmilePlus size={16} strokeWidth={1.75} />}</span>
            {!open && <span className={styles.tip} aria-hidden="true">Add reaction</span>}
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          {/* Focus returns by hand: at once after a pick or Escape, and not at all when people click away. */}
          <PopoverPrimitive.Content className={styles.picker} side="top" align="center" sideOffset={8} collisionPadding={12} aria-label="Add a reaction"
            onEscapeKeyDown={() => trigger.current?.focus()} onCloseAutoFocus={event => event.preventDefault()}>
            {/* An invisible arrow lets Radix place the transform origin on the trigger's centre, so the tray grows out of the button even when it shifts to stay on screen. */}
            <PopoverPrimitive.Arrow width={0} height={0} className={styles.arrow} />
            <Picker options={options} reacted={reacted} onPick={pick} />
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
    <span className={styles.srOnly} role="status">{announcement}</span>
  </div>;
}

export default Reactions;
