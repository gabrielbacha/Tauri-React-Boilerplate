// A stand-in for the Rust bridge, so the real interface renders in a plain browser for `pnpm run screenshot`.
// It is typed against `DesktopApi`: when the bridge gains a method, typecheck fails until this file has it too.
// Only `src/preview.ts` imports it, so the app build never includes it.
import { PRODUCT_NAME } from "@/shared/bindings";
import type {
  AppInfo,
  AppPreferences,
  DesktopApi,
  DesktopPlatform,
  PermissionStatus,
  PreferencesPatch,
} from "@/shared/desktop-api";
import type { SavedDocument } from "@/shared/persistence";

const NOW = "2026-01-15T09:30:00.000Z";

export interface PreviewOptions {
  platform?: DesktopPlatform;
  /** Called when the interface reveals the window, which it does once its first page has drawn. */
  onReveal?: () => void;
}

type Listener<T> = (value: T) => void;

function channel<T>(): { emit: (value: T) => void; on: (listener: Listener<T>) => () => void } {
  const listeners = new Set<Listener<T>>();
  return {
    emit: (value) => {
      for (const listener of listeners) listener(value);
    },
    on: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const never = (): (() => void) => () => {};
const nothing = async (): Promise<void> => {};

export function createPreviewDesktop({ platform = "macos", onReveal }: PreviewOptions = {}): DesktopApi {
  // Reduced motion keeps every screenshot at its resting frame.
  let preferences: AppPreferences = {
    shortcuts: {},
    zoom: 1,
    motion: "reduced",
    theme: "system",
    sidebarCollapsed: false,
    checkForUpdatesAutomatically: true,
    restoreWindows: true,
  };
  const preferencesChanged = channel<AppPreferences>();
  const update = async (patch: PreferencesPatch): Promise<AppPreferences> => {
    const defined = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== null && value !== undefined),
    );
    preferences = { ...preferences, ...defined };
    preferencesChanged.emit(preferences);
    return preferences;
  };

  const info: AppInfo = {
    name: PRODUCT_NAME,
    description: "Preview build",
    version: "1.0.0",
    platform,
    arch: "aarch64",
    packaged: false,
    protocol: "preview",
    supportEmail: "support@example.com",
  };
  const permissions: PermissionStatus[] = [
    { capability: "notifications", decision: "prompt" },
    { capability: "camera", decision: "prompt" },
    { capability: "microphone", decision: "prompt" },
  ];
  const documents = new Map<string, SavedDocument>();

  return {
    ready: nothing,
    documents: {
      list: async () => [...documents.values()].map(({ text: _text, ...summary }) => summary),
      get: async (id) => documents.get(id) ?? null,
      create: async (input) => {
        const document = { id: crypto.randomUUID(), ...input, revision: 1, createdAt: NOW, updatedAt: NOW };
        documents.set(document.id, document);
        return document;
      },
      save: async (id, revision, input) => {
        const current = documents.get(id);
        if (!current || current.revision !== revision) return { status: "conflict", document: current ?? null };
        const document = { ...current, ...input, revision: revision + 1 };
        documents.set(id, document);
        return { status: "saved", document };
      },
      delete: async (id) => documents.delete(id),
      onChanged: never,
      openText: async () => null,
      saveText: async () => null,
    },
    sharing: { copyWorkspaceSummary: nothing },
    links: { openKnownDestination: nothing },
    shortcuts: {
      set: async (id, binding) => {
        preferences = { ...preferences, shortcuts: { ...preferences.shortcuts, [id]: binding } };
        preferencesChanged.emit(preferences);
        return preferences;
      },
      reset: async () => {
        preferences = { ...preferences, shortcuts: {} };
        preferencesChanged.emit(preferences);
        return preferences;
      },
      record: nothing,
    },
    commands: { onCommand: never },
    app: { getInfo: async () => info },
    preferences: {
      get: async () => preferences,
      migrateInterface: async () => preferences,
      update,
      onChanged: preferencesChanged.on,
    },
    window: {
      platform,
      newWindow: nothing,
      getSession: async () => ({ route: "/", documentId: null }),
      setSession: nothing,
      setZoomFactor: () => {},
      minimize: nothing,
      toggleMaximize: nothing,
      close: nothing,
      quit: nothing,
      reveal: async () => onReveal?.(),
    },
    lifecycle: { setDirtyState: nothing, resolveInterruption: nothing, onInterruptionRequested: never },
    updates: {
      getState: async () => ({ status: "idle" }),
      getInfo: async () => ({ configured: true, checkedAt: NOW }),
      check: async () => ({ status: "idle" }),
      restart: nothing,
      onStateChanged: never,
    },
    tasks: {
      list: async () => [],
      copyDigest: nothing,
      clearCompleted: nothing,
      startFileHash: async () => null,
      cancel: nothing,
      retry: async () => {
        throw new Error("The preview has no background tasks.");
      },
      dismiss: nothing,
      onChanged: never,
    },
    permissions: {
      list: async () => permissions,
      request: async (capability) => ({ capability, decision: "session" }),
      reset: async () => permissions,
      onChanged: never,
    },
    deepLinks: { getProtocol: async () => info.protocol, ready: nothing, onIntent: never },
    startup: {
      getLaunchAtLogin: async () => ({ available: false, enabled: false }),
      setLaunchAtLogin: async () => ({ available: false, enabled: false }),
    },
    diagnostics: {
      get: async () => ({
        app: info,
        versions: { tauri: "2.0.0", webview: "preview" },
        updateStatus: "idle",
        protocolRegistered: false,
        webviewHealth: "healthy",
        placementError: null,
      }),
      copyReport: nothing,
      exportLogs: async () => false,
      getFolders: async () => ({ data: "~/Library/Application Support/preview", logs: "~/Library/Logs/preview" }),
      openFolder: nothing,
      reload: async () => window.location.reload(),
      resetPreferences: async () => preferences,
    },
  };
}
