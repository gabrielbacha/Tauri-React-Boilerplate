"use client";

import { useId } from "react";
import type { ReactNode, SVGProps } from "react";
import styles from "./icon-morph.module.css";

export type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";

export interface IconMorphIconProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "children"> {
  /**
   * The second state of the icon. menu: close, play: pause, plus: check, copy: check,
   * theme: moon, chevron: turned, bell: notifications on, heart: liked.
   */
  state?: boolean;
  /** Rendered size in px. Defaults to 24. */
  size?: number;
  /** Stroke width in the 24 unit grid. Defaults to 1.75. */
  strokeWidth?: number;
}

/**
 * A family of two-state icons. Fork (MOTION.md): the changed icon is the feedback, so each icon draws both states and CSS
 * crossfades them (opacity and a small scale, 120ms); the chevron turns in CSS. No springs, path morphs, bell ring or heart
 * burst, and no motion code. The icons are decorative; put them inside a button that carries the accessible name and
 * `aria-pressed`.
 */
export interface IconMorphProps extends IconMorphIconProps {
  name: IconMorphName;
}

function useIds() {
  return useId().replace(/[^a-zA-Z0-9-]/g, "");
}

function Frame({ size = 24, strokeWidth = 1.75, className, children, ...rest }: IconMorphIconProps & { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
    className={[styles.icon, className].filter(Boolean).join(" ")} {...rest}>{children}</svg>;
}

/** One state of a two-state icon; CSS fades and scales it in or out. */
function Layer({ on, children }: { on: boolean; children: ReactNode }) {
  return <g className={styles.layer} data-visible={on ? "" : undefined}>{children}</g>;
}

/** Menu to close. */
export function MenuIcon({ state = false, ...props }: IconMorphIconProps) {
  return <Frame {...props}>
    <Layer on={!state}><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></Layer>
    <Layer on={state}><path d="M6 6 L18 18" /><path d="M18 6 L6 18" /></Layer>
  </Frame>;
}

// Play is split down the middle into two quads; pause is two bars.
const PLAY = ["M7 4.5 L12 7.42 L12 16.58 L7 19.5 Z", "M12 7.42 L19.5 11.8 L19.5 12.2 L12 16.58 Z"];
const PAUSE = ["M6.5 5 L10 5 L10 19 L6.5 19 Z", "M14 5 L17.5 5 L17.5 19 L14 19 Z"];

/** Play to pause. */
export function PlayPauseIcon({ state = false, ...props }: IconMorphIconProps) {
  return <Frame {...props}>
    <Layer on={!state}>{PLAY.map(d => <path key={d} d={d} fill="currentColor" strokeWidth={1.5} />)}</Layer>
    <Layer on={state}>{PAUSE.map(d => <path key={d} d={d} fill="currentColor" strokeWidth={1.5} />)}</Layer>
  </Frame>;
}

/** Plus to check. */
export function PlusCheckIcon({ state = false, ...props }: IconMorphIconProps) {
  return <Frame {...props}>
    <Layer on={!state}><path d="M12 5 L12 19" /><path d="M5 12 L19 12" /></Layer>
    <Layer on={state}><path d="M20 6.5 L9.5 17" /><path d="M4.5 12 L9.5 17" /></Layer>
  </Frame>;
}

/** Copy to check. */
export function CopyCheckIcon({ state = false, ...props }: IconMorphIconProps) {
  return <Frame {...props}>
    <Layer on={!state}>
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      <rect x="8" y="8" width="14" height="14" rx="2" />
    </Layer>
    <Layer on={state}><path d="M5 12.5 L9.5 17 L19 7.5" /></Layer>
  </Frame>;
}

const RAYS = Array.from({ length: 8 }, (_, index) => {
  const angle = index * Math.PI / 4, c = Math.cos(angle), s = Math.sin(angle);
  const r = (value: number) => Math.round(value * 100) / 100;
  return `M${r(12 + c * 7.5)} ${r(12 + s * 7.5)} L${r(12 + c * 10)} ${r(12 + s * 10)}`;
});

/**
 * Sun to moon. The crescent is drawn as an outline: the disc's edge outside the shadow, and the shadow's edge inside the disc.
 */
export function SunMoonIcon({ state = false, ...props }: IconMorphIconProps) {
  const id = useIds();
  return <Frame {...props}>
    <defs>
      <mask id={`${id}-bite`} maskUnits="userSpaceOnUse" x="-8" y="-8" width="40" height="40">
        <rect x="-8" y="-8" width="40" height="40" fill="white" stroke="none" />
        <circle cx={18} cy={6} r={6.5} fill="black" stroke="none" />
      </mask>
      <clipPath id={`${id}-disc`}><circle cx={12} cy={12} r={8.5} /></clipPath>
    </defs>
    <Layer on={!state}><circle cx={12} cy={12} r={4.5} />{RAYS.map(d => <path key={d} d={d} />)}</Layer>
    <Layer on={state}>
      <circle cx={12} cy={12} r={8.5} mask={`url(#${id}-bite)`} />
      <circle cx={18} cy={6} r={6.5} clipPath={`url(#${id}-disc)`} />
    </Layer>
  </Frame>;
}

export interface ChevronIconProps extends IconMorphIconProps {
  /** Degrees the chevron turns when `state` is true. 180 flips down to up; 90 turns right to down. */
  turn?: number;
  /** Where the chevron points at rest. */
  pointing?: "down" | "right";
}

/** A chevron that turns in CSS, for disclosure and sort controls. */
export function ChevronIcon({ state = false, turn = 180, pointing = "down", ...props }: ChevronIconProps) {
  return <Frame {...props}>
    <path className={styles.chevron} d={pointing === "down" ? "M6 9 L12 15 L18 9" : "M9 6 L15 12 L9 18"}
      style={{ transform: `rotate(${state ? turn : 0}deg)` }} />
  </Frame>;
}

const BELL = "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9";
const CLAPPER = "M10.3 21a1.94 1.94 0 0 0 3.4 0";

/** Notifications on and off: off strikes the bell through. Fork (MOTION.md): the bell no longer rings when it turns on. */
export function BellIcon({ state = false, ...props }: IconMorphIconProps) {
  const id = useIds();
  return <Frame {...props}>
    <defs>
      <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
        <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
        <path d="M3 3 L21 21" stroke="black" strokeWidth={5} />
      </mask>
    </defs>
    <Layer on={state}><path d={BELL} /><path d={CLAPPER} /></Layer>
    <Layer on={!state}>
      <g mask={`url(#${id}-cut)`}><path d={BELL} /><path d={CLAPPER} /></g>
      <path d="M3 3 L21 21" />
    </Layer>
  </Frame>;
}

const HEART = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";

/** Like: the heart fills and takes the like color. Fork (MOTION.md): no pop, ring or sparks. */
export function HeartIcon({ state = false, className, ...props }: IconMorphIconProps) {
  return <Frame {...props} className={[styles.heart, className].filter(Boolean).join(" ")} data-on={state ? "" : undefined}>
    <path className={styles.heartFill} d={HEART} fill="currentColor" />
  </Frame>;
}

const ICONS: Record<IconMorphName, (props: IconMorphIconProps) => ReactNode> = {
  menu: MenuIcon,
  play: PlayPauseIcon,
  plus: PlusCheckIcon,
  copy: CopyCheckIcon,
  theme: SunMoonIcon,
  chevron: ChevronIcon,
  bell: BellIcon,
  heart: HeartIcon,
};

/** One entry point for every morphing icon: pick it by `name` and drive it with `state`. */
export function IconMorph({ name, ...props }: IconMorphProps) {
  const Icon = ICONS[name];
  return <Icon {...props} />;
}

export default IconMorph;
