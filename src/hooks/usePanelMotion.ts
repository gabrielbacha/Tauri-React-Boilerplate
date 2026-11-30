import { animate, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useInterfacePreferences } from "@/preferences/interface-preferences";

// The one spring for the sidebar and details panels. Slower than Arc's spring.smooth (0.3s), which is sized for
// height changes: a panel travels 275 to 320px. Clamp layout, not the spring itself.
export const PANEL_SPRING = { type: "spring", duration: 0.5, bounce: 0 } as const;

/**
 * `progress` runs from 0 to 1 as a panel closes and opens. `snap` puts it at a value at once, for a change that must
 * not animate: docking a sidebar that is already fully shown as a preview. The next animation then starts there.
 */
export function usePanelMotion(open: boolean): { progress: MotionValue<number>; snap: (value: 0 | 1) => void } {
  const progress = useMotionValue(open ? 1 : 0);
  const systemReduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { motion } = useInterfacePreferences();
  const reduced = motion === "reduced" || (motion === "system" && systemReduced);
  const bounded = useTransform(progress, (value) => Math.max(0, Math.min(1, value)));
  useEffect(() => {
    if (reduced) {
      progress.set(open ? 1 : 0);
      return;
    }
    const animation = animate(progress, open ? 1 : 0, PANEL_SPRING);
    return () => animation.stop();
  }, [open, progress, reduced]);
  return { progress: bounded, snap: (value) => progress.jump(value) };
}
