"use client";
import { forwardRef, useId, useRef } from "react";
import type { InputHTMLAttributes } from "react";
import { Search, X as Xmark } from "lucide-react";
import styles from "./search-field.module.css";
export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label: string; value: string; onValueChange: (value: string) => void;
  /** Fork: keeps the label for screen readers only, for a field whose placeholder and place already say what it is. */
  hideLabel?: boolean;
  /** Fork: `sm` fits a toolbar row; `md` is the form size. */
  size?: "sm" | "md";
}
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField({ label, value, onValueChange, hideLabel = false, size = "md", id, className, ...props }, ref) {
  const generated = useId(); const controlId = id ?? generated; const inputRef = useRef<HTMLInputElement | null>(null);
  const setRefs = (node: HTMLInputElement | null) => { inputRef.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; };
  // Clearing returns focus to the field, since the clear button unmounts under the pointer.
  function clear() { onValueChange(""); inputRef.current?.focus(); }
  return <div className={styles.field}><label htmlFor={controlId} className={hideLabel ? styles.srOnly : undefined}>{label}</label><div className={styles.shell} data-size={size} data-filled={value ? "true" : undefined}>
    <Search width={size === "sm" ? 15 : 18} height={size === "sm" ? 15 : 18} aria-hidden="true"/><input {...props} ref={setRefs} id={controlId} type="search" value={value} onChange={event => onValueChange(event.target.value)} className={[styles.input, className].filter(Boolean).join(" ")} />
    {/* The clear button has a reserved slot, so the field never changes width. Fork (MOTION.md): it fades in (CSS opacity), no scale or blur. */}
    <span className={styles.clearSlot}>{value ? <button type="button" onClick={clear} aria-label="Clear search"><Xmark width={16} height={16} aria-hidden="true" /></button> : null}</span>
  </div></div>;
});
