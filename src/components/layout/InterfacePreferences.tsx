import { LazyMotion, MotionConfig } from "motion/react";
import { useLayoutEffect, type ReactNode } from "react";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useInterfacePreferences } from "@/preferences/interface-preferences";

// "system" defers to the operating system; the other two override it.
const MOTION_CONFIG = { system: "user", reduced: "always", full: "never" } as const;

// Components use Motion's slim `m`; its animation features load after startup, out of the first chunk.
const loadMotionFeatures = () => import("./motion-features").then((module) => module.default);

/** Applies the in-app Motion and Interface-size preferences to the document, CSS, and Motion animations. */
export default function InterfacePreferences({ children }: { children: ReactNode }) {
  const { zoom, motion } = useInterfacePreferences();
  const systemReduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useLayoutEffect(() => {
    document.documentElement.dataset.reducedMotion = String(
      motion === "reduced" || (motion === "system" && systemReduced),
    );
  }, [motion, systemReduced]);
  useLayoutEffect(() => {
    window.desktop.window.setZoomFactor(zoom);
    // Native traffic-light positions are physical pixels; their CSS clearance must scale inversely.
    document.documentElement.style.setProperty("--interface-zoom", String(zoom));
  }, [zoom]);
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion={MOTION_CONFIG[motion]}>{children}</MotionConfig>
    </LazyMotion>
  );
}
