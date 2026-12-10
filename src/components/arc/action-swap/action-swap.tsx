"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./action-swap.module.css";

export type ActionSwapTone = "neutral" | "accent" | "success" | "warning" | "quiet";

export interface ActionSwapState {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: ActionSwapTone;
  /** Shown while `onAction` runs on the way into this state, such as "Sending" before "Sent". Without it the pill folds into a round spinner. */
  pendingLabel?: string;
  /** Milliseconds to hold this state before moving on by itself, for brief confirmations such as "Sent". */
  holdFor?: number;
}

export interface ActionSwapProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onChange" | "onClick" | "value" | "onDrag" | "onDragEnd" | "onDragStart" | "onAnimationStart"> {
  states: ActionSwapState[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, state: ActionSwapState) => void;
  /** Runs on press before the control moves on. Return a promise to show the working phase; a rejection shows `failureLabel`, then returns to the current state. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | PromiseLike<unknown>;
  failureLabel?: string;
  size?: "sm" | "md" | "lg";
}

type Phase = { kind: "idle" } | { kind: "working"; target: ActionSwapState } | { kind: "failed" };
const IDLE: Phase = { kind: "idle" };
const FAILURE_HOLD = 1800;
/** A fast response still shows the working shape long enough to read as a step, never as a flash. */
const MIN_WORKING = 450;
const ICON = 16;

/** A compact action that steps through a small set of related states: idle, working, done, and back.
 *  Fork (MOTION.md): tone, icon and label change at once and the pill sizes itself; while an action runs without a pending
 *  label the pill folds straight to a circle around its spinner. No width or padding spring, per-letter morph, blur or
 *  wiping success icon, and no motion code. The press is a CSS scale and the spinner still turns. */
export function ActionSwap({ states, value, defaultValue, onValueChange, onAction, failureLabel = "Try again", size = "md", className, disabled, style, ...props }: ActionSwapProps) {
  const firstId = states[0]?.id ?? "";
  const [internalValue, setInternalValue] = useState(defaultValue ?? firstId);
  const [phase, setPhase] = useState<Phase>(IDLE);
  const [spoken, setSpoken] = useState("");
  const run = useRef(0);
  const activeValue = value ?? internalValue;
  const activeIndex = Math.max(0, states.findIndex(state => state.id === activeValue));
  const activeState = states[activeIndex] ?? states[0];
  const nextState = states[(activeIndex + 1) % states.length] ?? activeState;
  const inactive = disabled || states.length < 2;
  const working = phase.kind === "working";
  const folded = phase.kind === "working" && !phase.target.pendingLabel;

  function commit(next: ActionSwapState) {
    setPhase(IDLE);
    if (value === undefined) setInternalValue(next.id);
    setSpoken(next.label);
    onValueChange?.(next.id, next);
  }
  function fail() {
    setPhase({ kind: "failed" });
    setSpoken(failureLabel);
  }
  function advance() {
    if (!activeState || !nextState || inactive || working) return;
    const next = nextState, id = ++run.current;
    let result: void | PromiseLike<unknown>;
    try { result = onAction?.(next, activeState); } catch { fail(); return; }
    if (!result || typeof result.then !== "function") { commit(next); return; }
    setPhase({ kind: "working", target: next });
    setSpoken(next.pendingLabel ?? "Working");
    const started = performance.now();
    const settle = (done: () => void) => window.setTimeout(() => { if (run.current === id) done(); }, Math.max(0, MIN_WORKING - (performance.now() - started)));
    result.then(() => settle(() => commit(next)), () => settle(fail));
  }

  // Timers read the latest props through a ref, so a parent re-render never restarts a hold.
  const latest = useRef({ commit, nextState });
  useLayoutEffect(() => { latest.current = { commit, nextState }; });
  useEffect(() => () => { run.current += 1; }, []);
  const holdFor = phase.kind === "idle" ? activeState?.holdFor : undefined;
  useEffect(() => {
    if (!holdFor) return;
    const timer = window.setTimeout(() => { const { commit: settle, nextState: next } = latest.current; if (next) settle(next); }, holdFor);
    return () => window.clearTimeout(timer);
  }, [holdFor, activeState?.id]);
  useEffect(() => {
    if (phase.kind !== "failed") return;
    const timer = window.setTimeout(() => setPhase(IDLE), FAILURE_HOLD);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (!activeState) return null;

  const view = phase.kind === "working" ? { key: "working", label: phase.target.pendingLabel ?? "", icon: <span className={styles.spinner} />, tone: activeState.tone ?? "neutral" }
    : phase.kind === "failed" ? { key: "failed", label: failureLabel, icon: <CircleAlert size={ICON} strokeWidth={1.75} />, tone: "danger" }
    : { key: `state:${activeState.id}`, label: activeState.label, icon: activeState.icon, tone: activeState.tone ?? "neutral" };

  const gap = Boolean(view.icon) && view.label.length > 0;
  return <>
    <button {...props} type={props.type ?? "button"} tabIndex={props.tabIndex ?? 0} className={[styles.button, styles[size], styles[view.tone], className].filter(Boolean).join(" ")} style={{ ...style, "--fold": folded ? 1 : 0 } as CSSProperties} disabled={inactive} aria-disabled={working || undefined} aria-busy={working || undefined} aria-label={view.label || activeState.label} data-phase={phase.kind} onClick={advance}>
      {view.icon ? <span className={styles.icon} aria-hidden="true"><span className={styles.iconPhase} data-tone={view.tone}>{view.icon}</span></span> : null}
      {view.label ? <span className={styles.glyphs} data-gap={gap || undefined} aria-hidden="true">{view.label}</span> : null}
    </button>
    <span className={styles.srOnly} role="status" aria-live="polite">{spoken}</span>
  </>;
}

export default ActionSwap;
