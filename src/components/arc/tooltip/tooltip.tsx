"use client";

import { cloneElement, useEffect, useState } from "react";
import type { PointerEvent, ReactElement, ReactNode } from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import styles from "./tooltip.module.css";

export interface TooltipProps {
  content: ReactNode;
  children: ReactElement;
  side?: "top" | "bottom" | "left" | "right";
}

const DELAY = 250;
const SKIP_WINDOW = 300;

/* Every Tooltip brings its own provider, so the skip window is shared here: while any tooltip is open, and briefly after the last one closes, the next opens without delay or travel. */
let warm = false;
let openCount = 0;
let coolTimer = 0;
const warmth = {
  get: () => warm,
  set(next: boolean) { warm = next; },
  opened() { openCount += 1; window.clearTimeout(coolTimer); warmth.set(true); },
  closed() { openCount = Math.max(0, openCount - 1); if (openCount) return; window.clearTimeout(coolTimer); coolTimer = window.setTimeout(() => warmth.set(false), SKIP_WINDOW); },
};

/**
 * Fork (MOTION.md): CSS fade only; changed text swaps at once instead of crossfading while the bubble springs to its size.
 * Fork: the warm state is read when the pointer arrives instead of subscribed to; a subscription re-rendered every tooltip
 * on the page each time one opened or closed (found in Skillroom).
 */
export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  const [delay, setDelay] = useState(() => (warmth.get() ? 0 : DELAY));
  // Controlled so the instant flag lands in the same render that mounts the content (Radix reports uncontrolled changes a frame late).
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  useEffect(() => {
    if (!open) return;
    warmth.opened();
    return warmth.closed;
  }, [open]);
  const childProps = children.props as { onPointerEnter?: (event: PointerEvent<HTMLElement>) => void };
  const trigger = cloneElement(children as ReactElement<typeof childProps>, {
    onPointerEnter: (event: PointerEvent<HTMLElement>) => { childProps.onPointerEnter?.(event); setDelay(warmth.get() ? 0 : DELAY); },
  });
  return <TooltipPrimitive.Provider delayDuration={DELAY} skipDelayDuration={0}>
    <TooltipPrimitive.Root open={open} delayDuration={delay} onOpenChange={next => { if (next) setInstant(warmth.get()); setOpen(next); }}>
      <TooltipPrimitive.Trigger asChild>{trigger}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content className={styles.tooltip} data-instant={instant || undefined} side={side} sideOffset={8} collisionPadding={12}>
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  </TooltipPrimitive.Provider>;
}

export default Tooltip;
