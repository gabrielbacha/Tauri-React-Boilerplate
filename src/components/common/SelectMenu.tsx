import ChevronDown from "lucide-react/dist/esm/icons/chevron-down.mjs";
import Search from "lucide-react/dist/esm/icons/search.mjs";
import { useState, type ReactElement, type ReactNode } from "react";

import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/common/Menu";
import { isComposingInput } from "@/utils/composition";

import styles from "./SelectMenu.module.css";
import arc from "@/components/arc/dropdown-menu/dropdown-menu.module.css";

interface SelectOption<Value extends string> {
  value: Value;
  label: string;
}

interface SelectMenuProps<Value extends string> {
  /** The trigger's data-id; select menus appear in repeated places. */
  "data-id"?: string;
  label: string;
  value: Value;
  options: readonly SelectOption<Value>[];
  displayValue?: string;
  icon?: ReactNode;
  disabled?: boolean;
  /** Show a search field; by default only lists longer than SEARCH_THRESHOLD get one. Property pickers always do. */
  searchable?: boolean;
  onValueChange: (value: Value) => void;
}

/** Lists longer than this get a search field, so a property is found by typing rather than scrolling. */
const SEARCH_THRESHOLD = 8;

/** A single choice from a list, drawn as Arc's menu trigger. Long lists get a search field, which Arc's Select lacks. */
export function SelectMenu<Value extends string>({
  "data-id": dataId,
  label,
  value,
  options,
  displayValue,
  icon,
  disabled,
  searchable: searchableProp,
  onValueChange,
}: SelectMenuProps<Value>): ReactElement {
  const selected = options.find((option) => option.value === value);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const searchable = searchableProp ?? options.length > SEARCH_THRESHOLD;
  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((option) => option.label.toLowerCase().includes(needle)) : options;
  const shownValue = displayValue ?? selected?.label ?? label;
  const choose = (option: SelectOption<Value>): void => {
    if (option.value !== value) onValueChange(option.value);
  };
  return (
    <Menu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setQuery("");
      }}
    >
      <MenuTrigger asChild>
        <button
          type="button"
          className={`${arc.trigger} ${styles.trigger}`}
          data-id={dataId}
          // The name carries the current value too, so it is heard and matches the visible text.
          aria-label={shownValue === label ? label : `${label}: ${shownValue}`}
          disabled={disabled}
        >
          {icon ? (
            <span className={arc.triggerIcon} aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span className={styles.value}>{shownValue}</span>
          <ChevronDown className={arc.chevron} aria-hidden="true" />
        </button>
      </MenuTrigger>
      <MenuContent align="start" className={styles.menu} aria-label={label}>
        {searchable ? (
          <label className={styles.search}>
            <Search aria-hidden="true" />
            <input
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder="Search"
              value={query}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- Typing narrows the list as soon as it opens.
              autoFocus
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (isComposingInput(event.nativeEvent)) {
                  event.stopPropagation();
                  return;
                }
                // Letters go to the field, not to the menu's type-ahead; arrows still move through items.
                if (!["ArrowDown", "ArrowUp", "Escape", "Tab"].includes(event.key)) event.stopPropagation();
                if (event.key === "Enter" && shown[0]) {
                  event.preventDefault();
                  choose(shown[0]);
                  setOpen(false);
                }
              }}
            />
          </label>
        ) : null}
        <MenuRadioGroup
          value={value}
          onValueChange={(next) => {
            const option = options.find((item) => item.value === next);
            if (option && option.value !== value) onValueChange(option.value);
          }}
        >
          {shown.map((option) => (
            <MenuRadioItem key={option.value} value={option.value} textValue={option.label}>
              {option.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        {searchable && !shown.length ? <p className={styles.empty}>No matches</p> : null}
      </MenuContent>
    </Menu>
  );
}
