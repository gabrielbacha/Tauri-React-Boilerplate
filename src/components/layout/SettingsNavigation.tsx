import { useLocation, useRouter } from "@tanstack/react-router";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left.mjs";
import Keyboard from "lucide-react/dist/esm/icons/keyboard.mjs";
import Monitor from "lucide-react/dist/esm/icons/monitor.mjs";
import Palette from "lucide-react/dist/esm/icons/palette.mjs";
import RefreshCw from "lucide-react/dist/esm/icons/refresh-cw.mjs";
import Search from "lucide-react/dist/esm/icons/search.mjs";
import Shield from "lucide-react/dist/esm/icons/shield.mjs";
import SlidersHorizontal from "lucide-react/dist/esm/icons/sliders-horizontal.mjs";
import X from "lucide-react/dist/esm/icons/x.mjs";
import { useState } from "react";

import { Hint } from "@/components/common/Hint";
import { IconButton } from "@/components/common/IconButton";
import {
  CATEGORIES,
  DEFAULT_SETTINGS_CATEGORY,
  SETTINGS_CATEGORIES,
  focusSetting,
  searchSettings,
  validateSettingsSearch,
  type SettingId,
  type SettingsCategory,
} from "@/settings/settings-navigation";

import NavItem from "./NavItem";

import styles from "./SettingsNavigation.module.css";
import arcInput from "@/components/arc/input/input.module.css";
const icons: Record<SettingsCategory, typeof Keyboard> = {
  general: Monitor,
  shortcuts: Keyboard,
  appearance: Palette,
  updates: RefreshCw,
  permissions: Shield,
  advanced: SlidersHorizontal,
};
export default function SettingsNavigation({ onBack, onNavigate }: { onBack: () => void; onNavigate: () => void }) {
  const router = useRouter();
  const section =
    useLocation({ select: (location) => validateSettingsSearch(location.search).section }) ?? DEFAULT_SETTINGS_CATEGORY;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = searchSettings(query);
  const go = async (category: SettingsCategory, setting?: SettingId): Promise<void> => {
    await router.navigate({ to: "/settings", search: { section: category, setting } });
    onNavigate();
    if (setting) requestAnimationFrame(() => focusSetting(setting));
  };
  return (
    <div className={styles.navigation}>
      <NavItem icon={<ArrowLeft />} className={styles.back} onClick={onBack}>
        Back to app
      </NavItem>
      <div className={styles.search}>
        <Search aria-hidden="true" />
        <input
          className={`${arcInput.input} ${styles.input}`}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={Boolean(query)}
          aria-label="Search settings"
          placeholder="Search settings"
          value={query}
          aria-controls={query ? "settings-search-results" : undefined}
          aria-activedescendant={query && results[active] ? `settings-result-${results[active].id}` : undefined}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape" && query) {
              event.preventDefault();
              setQuery("");
            }
            if ((event.key === "ArrowDown" || event.key === "ArrowUp") && results.length) {
              event.preventDefault();
              const next = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
              setActive(next);
              document.getElementById(`settings-result-${results[next].id}`)?.scrollIntoView({ block: "nearest" });
            }
            if (event.key === "Enter" && query && results[active]) {
              event.preventDefault();
              const item = results[active];
              void go(item.category, item.id);
            }
          }}
        />
        {query ? (
          <Hint label="Clear search" side="bottom">
            <IconButton
              label="Clear search"
              className={styles.clear}
              onClick={() => {
                setQuery("");
                document.querySelector<HTMLInputElement>('[aria-label="Search settings"]')?.focus();
              }}
            >
              <X aria-hidden="true" />
            </IconButton>
          </Hint>
        ) : null}
      </div>
      <p role="status" className="visually-hidden">
        {query ? (results.length ? `${results.length} matching settings` : "No matching settings") : ""}
      </p>
      {query ? (
        <div id="settings-search-results" className={styles.results} role="listbox" aria-label="Matching settings">
          {results.map((item, index) => (
            <button
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={active === index}
              id={`settings-result-${item.id}`}
              key={item.id}
              className={styles.result}
              onClick={() => void go(item.category, item.id)}
            >
              <span>{item.label}</span>
              <small>
                {CATEGORIES[item.category].label} · {item.description}
              </small>
            </button>
          ))}
          {!results.length ? <p className={styles.empty}>No matching settings</p> : null}
        </div>
      ) : (
        <nav aria-label="Settings categories" className={styles.nav}>
          {SETTINGS_CATEGORIES.map((category) => {
            const Icon = icons[category];
            return (
              <NavItem key={category} icon={<Icon />} active={section === category} onClick={() => void go(category)}>
                {CATEGORIES[category].label}
              </NavItem>
            );
          })}
        </nav>
      )}
    </div>
  );
}
