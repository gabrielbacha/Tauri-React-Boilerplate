import { focusFromScript, focusQuietly, markFound } from "@/utils/script-focus";

export const SETTINGS_CATEGORIES = [
  "general",
  "appearance",
  "shortcuts",
  "permissions",
  "updates",
  "advanced",
] as const;
export type SettingsCategory = (typeof SETTINGS_CATEGORIES)[number];
export const DEFAULT_SETTINGS_CATEGORY: SettingsCategory = "general";

/** Each category's sidebar label, page title and the line under the title. */
export const CATEGORIES: Record<SettingsCategory, { label: string; description: string }> = {
  general: { label: "General", description: "Choose what happens when the app starts." },
  appearance: { label: "Appearance", description: "Theme, interface size and motion." },
  shortcuts: {
    label: "Keyboard shortcuts",
    description: "Change the keys for any command. Shortcuts work in every window.",
  },
  permissions: { label: "Permissions", description: "Choose what the app may use on this device." },
  updates: { label: "Updates", description: "Your version, and how the app finds new ones." },
  advanced: { label: "Advanced", description: "Where your data lives, diagnostics for support, and recovery." },
};

/**
 * Every setting the search can find. `id` is the row's DOM id (`setting-<id>`) and the `setting` search
 * parameter, so `/settings?section=updates&setting=automatic-checks` opens the page and focuses that row.
 * `keywords` holds the words people search for that the label doesn't use.
 */
export const SETTINGS_INDEX = [
  {
    id: "launch-at-login",
    category: "general",
    label: "Open at login",
    description: "Start the app when you log in",
    keywords: "startup launch boot autostart login item sign in",
  },
  {
    id: "restore-windows",
    category: "general",
    label: "Reopen windows",
    description: "Restore your windows and documents when the app starts",
    keywords: "session startup restore previous last state",
  },
  {
    id: "theme",
    category: "appearance",
    label: "Theme",
    description: "Light, dark, or follow your system",
    keywords: "dark mode light mode color appearance",
  },
  {
    id: "interface-size",
    category: "appearance",
    label: "Interface size",
    description: "Make text and controls larger or smaller",
    keywords: "zoom scale font text size bigger smaller",
  },
  {
    id: "motion",
    category: "appearance",
    label: "Motion",
    description: "Reduce or turn on interface animation",
    keywords: "animation reduce reduced motion accessibility",
  },
  {
    id: "keyboard-shortcuts",
    category: "shortcuts",
    label: "Keyboard shortcuts",
    description: "Record, clear and reset shortcuts",
    keywords: "keys bindings hotkeys keybindings customize",
  },
  ...(
    [
      ["notifications", "Notifications", "Alerts when a background task finishes", "alerts banners"],
      ["camera", "Camera", "Video access, used only when you test it", "video webcam"],
      ["microphone", "Microphone", "Audio access, used only when you test it", "audio mic sound"],
    ] as const
  ).map(([id, label, description, keywords]) => ({
    id,
    category: "permissions" as const,
    label,
    description,
    keywords: `${keywords} privacy allow deny access`,
  })),
  {
    id: "reset-permissions",
    category: "permissions",
    label: "Reset all permissions",
    description: "Make the app ask again before it uses anything",
    keywords: "privacy forget decisions",
  },
  {
    id: "software-update",
    category: "updates",
    label: "Software update",
    description: "Your version, and a check for a newer one",
    keywords: "version upgrade install download restart release latest",
  },
  {
    id: "automatic-checks",
    category: "updates",
    label: "Check automatically",
    description: "Look for updates when the app starts",
    keywords: "automatic auto update startup background",
  },
  {
    id: "data-folder",
    category: "advanced",
    label: "Data folder",
    description: "Where the app keeps your documents and settings",
    keywords: "storage location path files database profile finder explorer",
  },
  {
    id: "logs-folder",
    category: "advanced",
    label: "Logs",
    description: "Open the folder with the app's log files",
    keywords: "log files debug support troubleshoot",
  },
  {
    id: "export-logs",
    category: "advanced",
    label: "Export logs",
    description: "Save the logs and diagnostics as a zip for support",
    keywords: "zip archive log files debug support send bug report",
  },
  {
    id: "diagnostics",
    category: "advanced",
    label: "Diagnostics",
    description: "Versions and health of the app",
    keywords: "debug support webview runtime protocol system info",
  },
  {
    id: "copy-report",
    category: "advanced",
    label: "Copy diagnostics",
    description: "Copy a report to paste into a support request",
    keywords: "clipboard debug support report",
  },
  {
    id: "reload-renderer",
    category: "advanced",
    label: "Reload window",
    description: "Restart this window's interface",
    keywords: "refresh recovery frozen stuck",
  },
  {
    id: "reset-preferences",
    category: "advanced",
    label: "Reset all settings",
    description: "Return every setting to its default",
    keywords: "defaults restore recovery preferences factory",
  },
] as const satisfies ReadonlyArray<{
  id: string;
  category: SettingsCategory;
  label: string;
  description: string;
  keywords: string;
}>;
export type SettingId = (typeof SETTINGS_INDEX)[number]["id"];
export type SettingsEntry = (typeof SETTINGS_INDEX)[number];

export function validateSettingsSearch(search: Record<string, unknown>): {
  section?: SettingsCategory;
  setting?: SettingId;
} {
  const section = SETTINGS_CATEGORIES.find((value) => value === search.section) ?? DEFAULT_SETTINGS_CATEGORY;
  const setting = SETTINGS_INDEX.find((item) => item.id === search.setting && item.category === section)?.id;
  return { section, ...(setting ? { setting } : {}) };
}

/**
 * Settings whose text holds every word of the query, as the start of a word, so "dark" finds Theme and
 * "app" does not match every description. A match in the label ranks above one in the description or keywords.
 */
export function searchSettings(query: string): SettingsEntry[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return SETTINGS_INDEX.map((item) => {
    const label = item.label.toLowerCase();
    const text = `${label} ${item.description} ${item.keywords} ${CATEGORIES[item.category].label}`.toLowerCase();
    if (!words.every((word) => startsWord(text, word))) return null;
    return { item, rank: words.filter((word) => startsWord(label, word)).length };
  })
    .filter((match) => match !== null)
    .toSorted((a, b) => b.rank - a.rank)
    .map((match) => match.item);
}

function startsWord(text: string, word: string): boolean {
  return text.startsWith(word) || text.includes(` ${word}`) || text.includes(`-${word}`);
}

export function focusSetting(id: string): void {
  const row = document.getElementById(`setting-${id}`);
  if (!row) return;
  row.scrollIntoView({ block: "nearest" });
  const control = row.querySelector<HTMLElement>('button:not(:disabled), select, input, [tabindex="0"]');
  if (!control) return focusFromScript(row);
  markFound(row);
  focusQuietly(control);
}
