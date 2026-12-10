"use client";

import { useMemo } from "react";
import styles from "./gauge.module.css";

type GaugeTone = "accent" | "success" | "warning" | "danger";
/** A band that starts at `from`: the highest band the value reaches sets the tone and names the state, so it never rests on color alone. */
export interface GaugeThreshold { from: number; tone: GaugeTone; label: string; }
export interface GaugeProps { value: number; min?: number; max?: number; label: string; detail?: string; tone?: GaugeTone; thresholds?: GaugeThreshold[]; }

/** A 270 degree ring open at the bottom, drawn clockwise from its lower left end. Drawn as an arc so the round cap stays exact. */
const radius = 42, start = -135, span = 270;
function arcFor(sweep: number) {
  const end = start + span * Math.min(1, Math.max(0, sweep));
  const at = (angle: number) => `${(50 + radius * Math.sin((angle * Math.PI) / 180)).toFixed(3)} ${(50 - radius * Math.cos((angle * Math.PI) / 180)).toFixed(3)}`;
  return `M ${at(start)} A ${radius} ${radius} 0 ${end - start > 180 ? 1 : 0} 1 ${at(end)}`;
}
const track = arcFor(1);

export function Gauge({ value, min = 0, max = 100, label, detail, tone = "accent", thresholds }: GaugeProps) {
  const safeMax = max > min ? max : min + 1;
  const percentage = Math.min(1, Math.max(0, (value - min) / (safeMax - min)));
  const displayValue = Math.round(percentage * 100);
  const bands = [...thresholds ?? []].sort((a, b) => a.from - b.from);
  const bandAt = (at: number) => bands.filter(threshold => at >= threshold.from - 1e-6).pop();
  const band = bandAt(value);
  // Fork (MOTION.md): no fill-in on view, no count-up, no digit-width spring and no label crossfade. The ring and number
  // show the value at once and are redrawn only when it changes.
  const path = useMemo(() => arcFor(percentage), [percentage]);
  // A zero value would leave a round-capped dot; the arc only shows once there is a sliver to draw.
  const arcOpacity = Math.min(1, percentage / .02);
  const activeTone = band?.tone ?? tone;

  return <figure className={[styles.figure, styles[activeTone]].join(" ")} aria-label={`${label}: ${value} of ${safeMax}${band ? `, ${band.label}` : ""}`}>
    <div className={styles.visual} role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={safeMax} aria-valuenow={Math.min(safeMax, Math.max(min, value))} aria-valuetext={`${displayValue}%${band ? `, ${band.label}` : ""}`}>
      <svg viewBox="0 0 100 90" aria-hidden="true" focusable="false"><path className={styles.track} d={track} /><path className={styles.arc} d={path} opacity={arcOpacity} /></svg>
      <div className={styles.readout} aria-hidden="true">
        <span className={styles.number}><span className={styles.digits}>{displayValue}</span><span className={styles.unit}>%</span></span>
        {thresholds && <span className={styles.status}>{band?.label ?? ""}</span>}
      </div>
    </div>
    <figcaption><strong>{label}</strong>{detail && <span className={styles.detail}>{detail}</span>}</figcaption>
  </figure>;
}

export default Gauge;
