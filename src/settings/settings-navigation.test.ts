import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS_CATEGORY, searchSettings, validateSettingsSearch } from "./settings-navigation";

describe("settings navigation", () => {
  it("retains valid categories and only valid setting targets within their category", () => {
    expect(validateSettingsSearch({ section: "advanced", setting: "logs-folder" })).toEqual({
      section: "advanced",
      setting: "logs-folder",
    });
    expect(validateSettingsSearch({ section: "appearance", setting: "logs-folder" })).toEqual({
      section: "appearance",
    });
    expect(validateSettingsSearch({ section: "invalid", setting: "__proto__" })).toEqual({
      section: DEFAULT_SETTINGS_CATEGORY,
    });
    expect(validateSettingsSearch({})).toEqual({ section: "general" });
  });

  it("matches every word as the start of a word in labels, descriptions and keywords", () => {
    expect(searchSettings("ZOOM").map((item) => item.id)).toEqual(["interface-size"]);
    expect(searchSettings("privacy").map((item) => item.id)).toEqual([
      "notifications",
      "camera",
      "microphone",
      "reset-permissions",
    ]);
    expect(searchSettings("copy clipboard").map((item) => item.id)).toEqual(["copy-report"]);
    expect(searchSettings("restore windows").map((item) => item.id)).toEqual(["restore-windows"]);
    expect(searchSettings("autostart").map((item) => item.id)).toEqual(["launch-at-login"]);
    // "pp" sits inside "app" but starts no word, so it finds nothing.
    expect(searchSettings("pp")).toEqual([]);
    expect(searchSettings("no match at all")).toEqual([]);
  });

  it("ranks a match in the label above one in the description", () => {
    expect(searchSettings("logs")[0]?.id).toBe("logs-folder");
  });
});
