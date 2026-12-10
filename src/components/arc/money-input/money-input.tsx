"use client";

import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ClipboardEvent as ReactClipboardEvent, FocusEvent as ReactFocusEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import styles from "./money-input.module.css";

export interface MoneyInputDetails {
  currency: string;
  /** The amount in major units, such as 12.5 for $12.50. */
  major: number | null;
  /** The amount as a full currency string, such as "$12.50". */
  formatted: string;
}

export interface MoneyInputProps {
  label: string;
  hideLabel?: boolean;
  /** Amount in minor units (cents for USD, yen for JPY). `null` is empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: MoneyInputDetails) => void;
  /** ISO 4217 code, such as "USD". */
  currency?: string;
  defaultCurrency?: string;
  onCurrencyChange?: (currency: string) => void;
  /** Codes offered by the currency menu. Pass one code to hide the menu. */
  currencies?: string[];
  /** Lowest amount in minor units. Checked when the field loses focus. */
  min?: number;
  /** Highest amount in minor units. Typing past it is refused with a nudge. */
  max?: number;
  /** Quick add chips in major units. Pass an empty array to hide them. */
  quickAdd?: number[];
  /** Arrow keys move by this many minor units. Defaults to one major unit; Shift moves ten times as far. */
  step?: number;
  /** Formatting locale. Fixed by default so server and client render the same digits. */
  locale?: string;
  description?: string;
  /** Replaces the built-in range message. */
  error?: string;
  disabled?: boolean;
  /** Adds a hidden input carrying the amount in minor units. */
  name?: string;
  id?: string;
  className?: string;
  onBlur?: (event: ReactFocusEvent<HTMLInputElement>) => void;
}

type Source = "type" | "chip" | "key" | "external";
type Part = { key: string; char: string; ghost: boolean };
type CurrencyInfo = { code: string; symbol: string; position: "prefix" | "suffix"; digits: number; name: string; whole: Intl.NumberFormat; full: Intl.NumberFormat };

const MAX_INTEGER_DIGITS = 12;

const infoCache = new Map<string, CurrencyInfo>();
function currencyInfo(code: string, locale: string): CurrencyInfo {
  const cacheKey = `${locale}:${code}`;
  const cached = infoCache.get(cacheKey);
  if (cached) return cached;
  const full = new Intl.NumberFormat(locale, { style: "currency", currency: code, currencyDisplay: "narrowSymbol", numberingSystem: "latn" });
  const parts = full.formatToParts(1);
  const symbolAt = parts.findIndex(part => part.type === "currency"), numberAt = parts.findIndex(part => part.type === "integer");
  const digits = full.resolvedOptions().maximumFractionDigits ?? 2;
  let name = code;
  try { name = new Intl.DisplayNames([locale], { type: "currency" }).of(code) ?? code; } catch { /* older engines keep the code */ }
  const info: CurrencyInfo = {
    code, symbol: parts[symbolAt]?.value ?? code, position: symbolAt < numberAt ? "prefix" : "suffix", digits, name: name.charAt(0).toUpperCase() + name.slice(1), full,
    whole: new Intl.NumberFormat(locale, { style: "currency", currency: code, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0, numberingSystem: "latn" }),
  };
  infoCache.set(cacheKey, info);
  return info;
}

function localeSymbols(locale: string) {
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn" }).formatToParts(12345.6);
  return { group: parts.find(part => part.type === "group")?.value ?? ",", decimal: parts.find(part => part.type === "decimal")?.value ?? "." };
}

/* A draft is the amount as typed in a canonical form: digits with an optional ".", such as "1234.5". */
const pow10 = (digits: number) => 10 ** digits;
function toMinor(draft: string, digits: number): number | null {
  if (!draft) return null;
  const [whole, fraction = ""] = draft.split(".");
  return Number(whole || "0") * pow10(digits) + Number(fraction.padEnd(digits, "0").slice(0, digits) || "0");
}
function fromMinor(minor: number | null | undefined, digits: number) {
  if (minor === null || minor === undefined || !Number.isFinite(minor)) return "";
  const text = String(Math.round(Math.abs(minor))).padStart(digits + 1, "0");
  return digits ? `${text.slice(0, text.length - digits)}.${text.slice(text.length - digits)}` : text;
}
/** Settles a draft the way it will be read back: fraction padded to the currency, leading zeros gone. */
function settle(draft: string, digits: number) { return draft ? fromMinor(toMinor(draft, digits), digits) : ""; }
/** Carries an amount across currencies with different minor units, keeping the major amount. */
function convertDraft(draft: string, digits: number) {
  if (!draft) return "";
  const [whole = "", fraction] = draft.split(".");
  if (!digits) return whole || "0";
  return fraction === undefined ? whole : `${whole}.${fraction.slice(0, digits)}`;
}

function groupInteger(whole: string, group: string) { return whole.replace(/\B(?=(\d{3})+(?!\d))/g, group); }
function displayOf(draft: string, symbols: { group: string; decimal: string }) {
  if (!draft) return "";
  const [whole = "", fraction] = draft.split(".");
  return groupInteger(whole, symbols.group) + (fraction !== undefined ? symbols.decimal + fraction : "");
}

/** Columns keyed by place value, so 9 → 10 keeps the ones column the ones column. Missing fraction digits are ghosts that hold their width. */
function partsOf(draft: string, digits: number, symbols: { group: string; decimal: string }): Part[] {
  const [whole = "", fraction] = draft ? draft.split(".") : [];
  const parts: Part[] = [];
  const intDigits = whole || "0";
  const ghostInt = !whole;
  [...intDigits].forEach((char, index) => {
    const place = intDigits.length - 1 - index;
    parts.push({ key: `i${place}`, char, ghost: ghostInt });
    if (place > 0 && place % 3 === 0) parts.push({ key: `g${place}`, char: symbols.group, ghost: ghostInt });
  });
  if (digits) {
    parts.push({ key: "d", char: symbols.decimal, ghost: fraction === undefined });
    for (let index = 0; index < digits; index++) parts.push({ key: `f${index}`, char: fraction?.[index] ?? "0", ghost: fraction === undefined || index >= fraction.length });
  }
  return parts;
}

/** Fork (MOTION.md): each character is a plain column that changes at once (no roll, width spring or blur); ghost cents only change color. */
function Glyphs({ parts }: { parts: Part[] }) {
  return <>{parts.map(part => <span key={part.key} className={styles.column} data-ghost={part.ghost || undefined}>{part.char}</span>)}</>;
}

/** The currency symbol swaps at once. */
function SymbolSlot({ symbol }: { symbol: string }) {
  return <span className={styles.symbol} aria-hidden="true">{symbol}</span>;
}

const isSignificant = (char: string, decimal: string) => /\d/.test(char) || char === decimal;
function positionAfter(text: string, count: number, decimal: string) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index++) if (isSignificant(text[index]!, decimal) && ++seen === count) return index + 1;
  return text.length;
}

/**
 * A currency amount field. Digits group as they are typed without moving the caret, the missing cents wait as faint ghosts
 * so the amount never changes width when it settles, long amounts scale down to fit instead of scrolling, and quick add chips
 * and arrow keys step the amount. The value comes out in minor units, so $12.50 is 1250.
 * Fork (MOTION.md): digits and the symbol change at once; the fit scale applies at once; a refused change answers with the
 * range flash only (no sideways kick); the currency menu opens with a 120ms CSS fade and .98 scale, closes at once, and
 * highlights with a CSS background instead of a gliding highlight; messages fade in without a height spring or blur.
 */
export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput({
  label, hideLabel = false, value, defaultValue = null, onValueChange, currency: currencyProp, defaultCurrency = "USD", onCurrencyChange,
  currencies = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "INR"], min, max, quickAdd = [10, 50, 100], step: stepProp, locale = "en-US",
  description, error, disabled = false, name, id, className, onBlur,
}, forwardedRef) {
  const uid = useId();
  const inputId = id ?? `${uid}-amount`;
  const hintId = `${inputId}-hint`, errorId = `${inputId}-error`, rangeId = `${inputId}-range`;

  const [innerCurrency, setInnerCurrency] = useState(defaultCurrency);
  const code = currencyProp ?? innerCurrency;
  const info = useMemo(() => currencyInfo(code, locale), [code, locale]);
  const symbols = useMemo(() => localeSymbols(locale), [locale]);
  const step = stepProp && stepProp > 0 ? stepProp : pow10(info.digits);

  const [draft, setDraft] = useState(() => fromMinor(value !== undefined ? value : defaultValue, info.digits));
  const minor = toMinor(draft, info.digits);

  const [seenValue, setSeenValue] = useState(value);
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== undefined && value !== minor) setDraft(fromMinor(value, info.digits));
  }

  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [limitFlash, setLimitFlash] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(forwardedRef, () => inputRef.current as HTMLInputElement);
  const pendingCaret = useRef<number | null>(null);
  const latest = useRef({ minor, draft });
  useLayoutEffect(() => { latest.current = { minor, draft }; });

  const money = useCallback((amount: number | null) => amount === null ? "" : info.full.format(amount / pow10(info.digits)), [info]);
  const display = displayOf(draft, symbols);
  const parts = useMemo(() => partsOf(draft, info.digits, symbols), [draft, info.digits, symbols]);

  /* ---------------------------------------------- Limits and feedback ---------------------------------------------- */

  const flashTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  function refuse(toward: 1 | -1, limit: number) {
    setLimitFlash(count => count + 1);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setLimitFlash(0), 1400);
    setAnnouncement(`${toward > 0 ? "Maximum" : "Minimum"} is ${money(limit)}`);
  }

  function emit(nextMinor: number | null, nextInfo = info) {
    onValueChange?.(nextMinor, { currency: nextInfo.code, major: nextMinor === null ? null : nextMinor / pow10(nextInfo.digits), formatted: nextMinor === null ? "" : nextInfo.full.format(nextMinor / pow10(nextInfo.digits)) });
  }

  function setAmount(nextDraft: string, nextSource: Source) {
    const nextMinor = toMinor(nextDraft, info.digits);
    setDraft(nextDraft);
    latest.current = { minor: nextMinor, draft: nextDraft };
    if (nextMinor !== minor) emit(nextMinor);
    if (nextSource !== "type") setAnnouncement(money(nextMinor));
  }

  /* ---------------------------------------------- Typing ---------------------------------------------- */

  /** Reads what the input holds into a draft and counts the digits and decimal before the caret, so the caret can return to the same spot. */
  function sanitize(raw: string, caret: number) {
    let out = "", before = 0, dot = false;
    for (let index = 0; index < raw.length; index++) {
      const char = raw[index]!;
      let kept = "";
      if (/\d/.test(char)) kept = char;
      else if ((char === symbols.decimal || (char === "." && symbols.group !== ".")) && info.digits > 0 && !dot) { kept = "."; dot = true; }
      if (!kept) continue;
      out += kept;
      if (index < caret) before++;
    }
    const pieces = out.split(".");
    let whole = pieces[0]!;
    const fraction = pieces[1];
    const stripped = whole.length - (whole.replace(/^0+/, "").length);
    whole = whole.replace(/^0+/, "");
    let shift = -Math.min(stripped, before);
    if (fraction !== undefined && !whole) { whole = "0"; shift += 1; }
    if (fraction === undefined && !whole && stripped) { whole = "0"; shift += 1; }
    if (fraction !== undefined && fraction.length > info.digits) return null;
    if (whole.length > MAX_INTEGER_DIGITS) return null;
    return { draft: fraction !== undefined ? `${whole}.${fraction}` : whole, before: Math.max(0, before + shift) };
  }

  function applyRaw(raw: string, caret: number) {
    const result = sanitize(raw, caret);
    // A refused keystroke keeps the caret where it was: one significant character before where the browser left it.
    if (!result) { pendingCaret.current = Math.max(0, [...raw.slice(0, caret)].filter(char => isSignificant(char, symbols.decimal) || char === ".").length - 1); rerender(); return; }
    const nextMinor = toMinor(result.draft, info.digits);
    if (max !== undefined && nextMinor !== null && nextMinor > max) {
      pendingCaret.current = Math.max(0, result.before - 1);
      refuse(1, max);
      rerender();
      return;
    }
    pendingCaret.current = result.before;
    setAmount(result.draft, "type");
  }

  useLayoutEffect(() => {
    const input = inputRef.current, count = pendingCaret.current;
    pendingCaret.current = null;
    if (!input || count === null || document.activeElement !== input) return;
    const position = positionAfter(input.value, count, symbols.decimal);
    input.setSelectionRange(position, position);
  });

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const moves: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (event.key in moves) {
      event.preventDefault();
      const amount = moves[event.key]! * step * (event.shiftKey && Math.abs(moves[event.key]!) === 1 ? 10 : 1);
      nudge(amount, "key");
      return;
    }
    if (event.key === "Enter") { setDraft(settle(draft, info.digits)); pendingCaret.current = Number.MAX_SAFE_INTEGER; return; }
    const start = input.selectionStart ?? 0, end = input.selectionEnd ?? 0;
    if (start !== end || event.metaKey || event.ctrlKey || event.altKey) return;
    // Deleting a group separator deletes the digit before it instead of doing nothing.
    if (event.key === "Backspace" && start > 1 && input.value[start - 1] === symbols.group) { event.preventDefault(); applyRaw(input.value.slice(0, start - 2) + input.value.slice(start - 1), start - 2); }
    if (event.key === "Delete" && input.value[start] === symbols.group) { event.preventDefault(); applyRaw(input.value.slice(0, start + 1) + input.value.slice(start + 2), start); }
  }

  function onPaste(event: ReactClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text").trim();
    if (!text) return;
    event.preventDefault();
    // "$1,234.56", "1.234,56 €", "1234.5": a final separator followed by one or two digits is the decimal; the rest are groups.
    const match = /[.,](\d{1,2})\s*\D*$/.exec(text);
    const whole = (match ? text.slice(0, match.index) : text).replace(/\D/g, "");
    const pasted = match && info.digits ? `${whole}.${match[1]}` : whole;
    if (!/\d/.test(pasted)) return;
    const input = event.currentTarget;
    const start = input.selectionStart ?? 0, end = input.selectionEnd ?? 0;
    const inserted = pasted.replace(".", symbols.decimal);
    const replaceAll = start === 0 && end === input.value.length || !input.value;
    const raw = replaceAll ? inserted : input.value.slice(0, start) + inserted + input.value.slice(end);
    applyRaw(raw, replaceAll ? raw.length : start + inserted.length);
  }

  /* ---------------------------------------------- Steps and chips ---------------------------------------------- */

  function nudge(amount: number, nextSource: Source) {
    const from = latest.current.minor ?? 0;
    const floor = min ?? 0, ceiling = max ?? Number.MAX_SAFE_INTEGER;
    let next = from + amount;
    if (next > ceiling) { if (from >= ceiling) { refuse(1, ceiling); return; } next = ceiling; refuse(1, ceiling); }
    if (next < floor) { if (from <= floor && latest.current.minor !== null) { refuse(-1, floor); return; } next = floor; }
    pendingCaret.current = Number.MAX_SAFE_INTEGER;
    setAmount(fromMinor(next, info.digits), nextSource);
  }

  /* ---------------------------------------------- Fit to width ---------------------------------------------- */

  const wrapRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wrap = wrapRef.current, group = groupRef.current;
    if (!wrap || !group || typeof ResizeObserver === "undefined") return;
    // offsetWidth ignores the scale, so the natural width is measured as laid out.
    const fit = () => {
      const natural = group.offsetWidth, room = wrap.clientWidth;
      group.style.scale = String(natural > 0 && room > 0 ? Math.min(1, room / natural) : 1);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(wrap); observer.observe(group);
    return () => observer.disconnect();
  }, []);

  /* ---------------------------------------------- Currency menu ---------------------------------------------- */

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(code);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef(new Map<string, HTMLElement>());
  const options = useMemo(() => currencies.map(entry => currencyInfo(entry, locale)), [currencies, locale]);
  const canSwitch = options.length > 1;

  const openMenu = () => { if (disabled) return; setActiveCode(code); setMenuOpen(true); };
  const closeMenu = useCallback((focusButton: boolean) => { setMenuOpen(false); if (focusButton) menuButtonRef.current?.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => { if (menuOpen) listRef.current?.focus({ preventScroll: true }); }, [menuOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    const down = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) closeMenu(false); };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [closeMenu, menuOpen]);

  useLayoutEffect(() => {
    const node = menuOpen ? optionRefs.current.get(activeCode) : undefined;
    node?.scrollIntoView?.({ block: "nearest" });
  }, [activeCode, menuOpen]);

  function chooseCurrency(next: CurrencyInfo) {
    closeMenu(true);
    if (next.code === code) return;
    const nextDraft = focused ? convertDraft(draft, next.digits) : settle(convertDraft(draft, next.digits), next.digits);
    const nextMinor = toMinor(nextDraft, next.digits);
    if (currencyProp === undefined) setInnerCurrency(next.code);
    onCurrencyChange?.(next.code);
    setDraft(nextDraft);
    latest.current = { minor: nextMinor, draft: nextDraft };
    emit(nextMinor, next);
    setAnnouncement(`${next.name}${nextMinor === null ? "" : `, ${next.full.format(nextMinor / pow10(next.digits))}`}`);
  }

  const typeahead = useRef({ buffer: "", at: 0 });
  function onMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const at = options.findIndex(option => option.code === activeCode);
    const go = (index: number) => { event.preventDefault(); setActiveCode(options[Math.max(0, Math.min(options.length - 1, index))]!.code); };
    switch (event.key) {
      case "ArrowDown": go(at + 1); return;
      case "ArrowUp": go(at - 1); return;
      case "Home": go(0); return;
      case "End": go(options.length - 1); return;
      case "Enter": case " ": event.preventDefault(); if (options[at]) chooseCurrency(options[at]); return;
      case "Escape": event.preventDefault(); event.stopPropagation(); closeMenu(true); return;
      case "Tab": closeMenu(false); return;
    }
    if (event.key.length === 1 && /\w/.test(event.key)) {
      const now = performance.now(), state = typeahead.current;
      state.buffer = now - state.at > 600 ? event.key.toLowerCase() : state.buffer + event.key.toLowerCase();
      state.at = now;
      const hit = options.find(option => option.code.toLowerCase().startsWith(state.buffer) || option.name.toLowerCase().startsWith(state.buffer));
      if (hit) { event.preventDefault(); setActiveCode(hit.code); }
    }
  }

  /* ---------------------------------------------- Messages ---------------------------------------------- */

  const range = min !== undefined && max !== undefined ? `${money(min)} to ${money(max)}` : max !== undefined ? `Up to ${money(max)}` : min !== undefined ? `At least ${money(min)}` : "";
  const outOfRange = minor !== null && ((min !== undefined && minor < min) || (max !== undefined && minor > max));
  const belowMin = minor !== null && min !== undefined && minor < min;
  const builtIn = touched && !focused && outOfRange ? belowMin ? `The minimum is ${money(min ?? 0)}` : `The maximum is ${money(max ?? 0)}` : undefined;
  const message = error ?? builtIn;
  const invalid = !!message;
  const describedBy = [range ? rangeId : null, description ? hintId : null, message ? errorId : null].filter(Boolean).join(" ") || undefined;
  const chips = quickAdd.filter(amount => amount > 0);

  return <div className={[styles.field, className].filter(Boolean).join(" ")} data-disabled={disabled || undefined}>
    <label htmlFor={inputId} className={hideLabel ? styles.srOnly : styles.label}>{label}</label>

    <div className={styles.control} data-invalid={invalid || undefined} data-focused={focused || undefined}>
      <div ref={wrapRef} className={styles.amountWrap} onMouseDown={event => { if (event.target !== inputRef.current) event.preventDefault(); }}
        onClick={event => { if (!disabled && event.target !== inputRef.current) { const input = inputRef.current; input?.focus(); input?.setSelectionRange(input.value.length, input.value.length); } }}>
        <div ref={groupRef} className={styles.group}>
          {info.position === "prefix" && <SymbolSlot symbol={info.symbol} />}
          <span className={styles.number}>
            <span className={styles.mirror} aria-hidden="true" data-empty={!draft || undefined}><Glyphs parts={parts} /></span>
            <input ref={inputRef} id={inputId} className={styles.input} type="text" role="spinbutton" inputMode={info.digits ? "decimal" : "numeric"} autoComplete="off" spellCheck={false}
              value={display} disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} aria-label={hideLabel ? label : undefined}
              aria-valuenow={minor === null ? undefined : minor / pow10(info.digits)} aria-valuetext={minor === null ? "Empty" : money(minor)}
              aria-valuemin={min === undefined ? undefined : min / pow10(info.digits)} aria-valuemax={max === undefined ? undefined : max / pow10(info.digits)}
              onChange={event => applyRaw(event.currentTarget.value, event.currentTarget.selectionStart ?? event.currentTarget.value.length)}
              onKeyDown={onKeyDown} onPaste={onPaste} onFocus={() => setFocused(true)}
              onBlur={event => { setFocused(false); setTouched(true); if (draft) setDraft(settle(draft, info.digits)); onBlur?.(event); }} />
          </span>
          {info.position === "suffix" && <SymbolSlot symbol={info.symbol} />}
        </div>
      </div>

      {canSwitch ? <div ref={menuRef} className={styles.menuAnchor}>
        <button ref={menuButtonRef} type="button" className={styles.currencyButton} disabled={disabled} aria-haspopup="listbox" aria-expanded={menuOpen} aria-controls={`${uid}-currencies`}
          aria-label={`Currency, ${info.name}`} data-open={menuOpen || undefined} onClick={() => (menuOpen ? closeMenu(true) : openMenu())}
          onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); openMenu(); } }}>
          <span className={styles.code}>{code}</span>
          <span className={styles.chevron} aria-hidden="true"><ChevronDown size={16} strokeWidth={1.75} /></span>
        </button>
        {menuOpen && <div className={styles.menu}>
            <div ref={listRef} id={`${uid}-currencies`} className={styles.list} role="listbox" tabIndex={-1} aria-label="Currency" aria-activedescendant={`${uid}-cur-${activeCode}`} onKeyDown={onMenuKeyDown}>
              {options.map(option => <div key={option.code} id={`${uid}-cur-${option.code}`} role="option" aria-selected={option.code === code} className={styles.option}
                data-active={option.code === activeCode || undefined} ref={node => { if (node) optionRefs.current.set(option.code, node); else optionRefs.current.delete(option.code); }}
                onPointerMove={event => { if (event.pointerType === "mouse" && option.code !== activeCode) setActiveCode(option.code); }}
                onPointerDown={event => event.preventDefault()} onClick={() => chooseCurrency(option)}>
                <span className={styles.optionSymbol} aria-hidden="true">{option.symbol}</span>
                <span className={styles.optionCode}>{option.code}</span>
                <span className={styles.optionName}>{option.name}</span>
                <span className={styles.check} data-on={option.code === code || undefined} aria-hidden="true"><Check size={16} strokeWidth={1.75} /></span>
              </div>)}
            </div>
          </div>}
      </div> : <span className={styles.codeStatic}>{code}</span>}
    </div>

    {(chips.length > 0 || range) && <div className={styles.toolbar}>
      {chips.length > 0 && <div className={styles.chips} role="group" aria-label="Quick add">
        {chips.map(amount => {
          const add = amount * pow10(info.digits);
          const atMax = max !== undefined && (minor ?? 0) >= max;
          return <button key={amount} type="button" className={styles.chip} disabled={disabled} aria-disabled={atMax || undefined} aria-controls={inputId}
            aria-label={`Add ${info.whole.format(amount)}`} onClick={() => nudge(add, "chip")}>+{info.whole.format(amount)}</button>;
        })}
      </div>}
      {range && <span id={rangeId} className={styles.range} data-flash={limitFlash > 0 || undefined}>{range}</span>}
    </div>}

    {(message || description) && <span className={styles.messageSlot}>
      <span key={message ?? description} id={message ? errorId : hintId} className={message ? styles.error : styles.hint} role={message ? "alert" : undefined}>{message ?? description}</span>
    </span>}

    {name && <input type="hidden" name={name} value={minor ?? ""} />}
    <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
  </div>;
});

MoneyInput.displayName = "MoneyInput";

export default MoneyInput;
