"use client";

import { useCopyFeedback, type CopyFeedbackState } from "../lib/use-copy-feedback";
import styles from "./copy-button.module.css";

export interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  iconOnly?: boolean;
  variant?: "outline" | "plain";
  disabled?: boolean;
  onCopied?: () => void;
}

function CopyIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2.5" />
    <path d="M5 15c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2" />
  </svg>;
}

function CheckIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>;
}

function ErrorIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M12 7.5v5" /><path d="M12 16.2h.01" />
  </svg>;
}

/**
 * The glyph a copy control shows: the copy icon at rest, a tick on success, a short alert mark on failure. Shared with the
 * site's copy controls.
 *
 * Fork (MOTION.md): the changed icon is the feedback, so the three glyphs stay mounted and CSS crossfades them (opacity and a
 * small scale, 120ms); the tick is not drawn in. `pulse` (upstream: redraws the tick when the same value is copied twice) and
 * `reduced` (CSS handles reduced motion) are accepted and do nothing.
 */
// pulse and reduced stay in the type for upstream compatibility and are not read (see the doc above).
export function CopyGlyph({ state, size = 16 }: { state: CopyFeedbackState; pulse?: number; size?: number; reduced?: boolean }) {
  return <span className={styles.glyph} style={{ width: size, height: size }} data-state={state} aria-hidden="true">
    <span className={styles.glyphLayer} data-state="idle" data-visible={state === "idle" || undefined}><CopyIcon size={size} /></span>
    <span className={styles.glyphLayer} data-state="copied" data-visible={state === "copied" || undefined}><CheckIcon size={size} /></span>
    <span className={styles.glyphLayer} data-state="error" data-visible={state === "error" || undefined}><ErrorIcon size={size} /></span>
  </span>;
}

/**
 * Fork (MOTION.md): the press is a CSS :active scale (upstream: a Motion `whileTap` spring). The label cell keeps the width
 * of its longest word, so the button never resizes, and the word swaps at once instead of crossfading.
 */
export function CopyButton({ value, label = "Copy", className, iconOnly = false, variant = "outline", disabled, onCopied }: CopyButtonProps) {
  const { state, copy } = useCopyFeedback(1800);
  const text = state === "copied" ? "Copied" : state === "error" ? "Failed" : label;

  async function handleCopy() {
    if (await copy(value)) onCopied?.();
  }

  return <><button
    type="button"
    className={[styles.button, iconOnly && styles.iconOnly, variant === "plain" && styles.plain, className].filter(Boolean).join(" ")}
    onClick={() => void handleCopy()}
    aria-label={label}
    data-copy-state={state}
    disabled={disabled}
  >
    <CopyGlyph state={state} />
    {/* The label keeps the width of its longest word, so the button never resizes and nothing around it moves. */}
    {!iconOnly && <span className={styles.label} aria-hidden="true">
      {[label, "Copied", "Failed"].map((word, index) => <span key={index} className={styles.sizer}>{word}</span>)}
      <span className={styles.word}>{text}</span>
    </span>}
  </button><span className={styles.srOnly} role="status" aria-live="polite">{state === "idle" ? "" : state === "error" ? `${label}: Could not copy` : `${label}: Copied`}</span></>;
}
