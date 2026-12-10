"use client";
import { useId } from "react";
import styles from "./radio-group.module.css";
export interface RadioGroupProps { label: string; options: { value: string; label: string; description?: string }[]; value: string; onValueChange: (value: string) => void; name?: string }

/**
 * Fork (MOTION.md): the checked row carries its own border and fill (no highlight gliding between rows) and the dot scales in
 * with a CSS transition. Arrow keys work as native radios. Rows and text never resize.
 */
export function RadioGroup({ label, options, value, onValueChange, name }: RadioGroupProps) {
  const id = useId();
  return <fieldset className={styles.group}><legend>{label}</legend><div className={styles.options}>
    {options.map(option => { const checked = value === option.value; return <label className={styles.option} key={option.value}>
      <input type="radio" name={name ?? id} value={option.value} checked={checked} onChange={() => onValueChange(option.value)}/>
      <span className={styles.mark} aria-hidden="true"><span className={styles.dot}/></span>
      <span><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span>
    </label>; })}
  </div></fieldset>;
}
