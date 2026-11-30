import {
  useCallback,
  useMemo,
  useLayoutEffect,
  createContext,
  useContext,
  useState,
  useRef,
  type ReactNode,
} from "react";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useDirtyState } from "@/context/DirtyStateContext";
import { useSavedDocument } from "@/hooks/useSavedDocument";
import type { TextDocument } from "@/shared/workspace";
import { notify } from "@/utils/notify";

type SessionDraft = ReturnType<typeof useSavedDocument>;
type ScratchpadState = Pick<
  SessionDraft,
  | "draft"
  | "savedDraft"
  | "dirty"
  | "title"
  | "document"
  | "documents"
  | "busy"
  | "pendingAction"
  | "conflict"
  | "hasMore"
  | "listError"
  | "statusLabel"
>;
type ScratchpadActions = Omit<SessionDraft, keyof ScratchpadState | "pendingWrite"> & {
  importText: () => Promise<void>;
  exportText: () => Promise<void>;
};
type Scratchpad = ScratchpadState & ScratchpadActions;
/** Dirty-state source names; the leave confirmation words its message by which one is set. */
export const UNSAVED_DOCUMENT = "Unsaved document changes";
export const SAVE_IN_PROGRESS = "Document save in progress";
const StateContext = createContext<ScratchpadState | null>(null);
const ActionsContext = createContext<ScratchpadActions | null>(null);
export function ScratchpadProvider({ children }: { children: ReactNode }) {
  const draft = useSavedDocument();
  useDirtyState(UNSAVED_DOCUMENT, draft.dirty);
  useDirtyState(SAVE_IN_PROGRESS, draft.pendingWrite);
  const busy = useRef(false);
  const [incoming, setIncoming] = useState<TextDocument | null>(null);
  const [name, setName] = useState("scratchpad.txt");
  const latest = useRef({ ...draft, name });
  useLayoutEffect(() => {
    latest.current = { ...draft, name };
  });
  const replace = useCallback((document: TextDocument): void => {
    if (!latest.current.replaceDraft(document.content, document.displayName)) {
      notify.error("Unable to import that document. Try again.");
      return;
    }
    setName(document.displayName);
    setIncoming(null);
    notify.success("Document imported. Save to keep it.");
  }, []);
  const importText = useCallback(async (): Promise<void> => {
    if (busy.current || latest.current.busy) return;
    busy.current = true;
    try {
      const document = await window.desktop.documents.openText();
      if (document) {
        if (latest.current.dirty) setIncoming(document);
        else replace(document);
      }
    } catch {
      notify.error("Unable to import. Choose a UTF-8 .txt or .md file of at most 10,000 characters (40 KB).");
    } finally {
      busy.current = false;
    }
  }, [replace]);
  const exportText = useCallback(async (): Promise<void> => {
    if (busy.current || latest.current.busy) return;
    busy.current = true;
    try {
      const result = await window.desktop.documents.saveText({
        suggestedName: latest.current.name,
        content: latest.current.draft,
      });
      if (result) notify.success(`Exported ${result.displayName}`);
    } catch {
      notify.error("Unable to export the document. Choose another folder and try again.");
    } finally {
      busy.current = false;
    }
  }, []);
  const actions = useMemo<ScratchpadActions>(
    () => ({
      loadMore: () => latest.current.loadMore(),
      refreshDocuments: () => latest.current.refreshDocuments(),
      setTitle: (value) => latest.current.setTitle(value),
      saveAsNew: () => latest.current.saveAsNew(),
      selectDocument: (id) => latest.current.selectDocument(id),
      reloadSaved: () => latest.current.reloadSaved(),
      deleteDocument: () => latest.current.deleteDocument(),
      setDraft: (value) => latest.current.setDraft(value),
      saveDraft: () => latest.current.saveDraft(),
      replaceDraft: (text) => latest.current.replaceDraft(text),
      discardDraft: () => latest.current.discardDraft(),
      importText,
      exportText,
    }),
    [importText, exportText],
  );
  const state = useMemo<ScratchpadState>(
    () => ({
      hasMore: draft.hasMore,
      statusLabel: draft.statusLabel,
      listError: draft.listError,
      title: draft.title,
      document: draft.document,
      documents: draft.documents,
      busy: draft.busy,
      pendingAction: draft.pendingAction,
      conflict: draft.conflict,
      draft: draft.draft,
      savedDraft: draft.savedDraft,
      dirty: draft.dirty,
    }),
    [
      draft.draft,
      draft.savedDraft,
      draft.dirty,
      draft.title,
      draft.document,
      draft.documents,
      draft.busy,
      draft.pendingAction,
      draft.conflict,
      draft.hasMore,
      draft.statusLabel,
      draft.listError,
    ],
  );
  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>
        {children}
        <ConfirmDialog
          id="replace-draft-dialog"
          open={incoming !== null}
          title="Replace unsaved document?"
          description="Importing replaces the open document. Save or export it first if you want to keep it."
          cancelLabel="Keep current document"
          confirmLabel="Replace document"
          onCancel={() => setIncoming(null)}
          onConfirm={() => incoming && replace(incoming)}
        />
      </StateContext.Provider>
    </ActionsContext.Provider>
  );
}
export function useScratchpadActions(): ScratchpadActions {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error("ScratchpadProvider is required.");
  return actions;
}

export function useScratchpad(): Scratchpad {
  const state = useContext(StateContext);
  const actions = useScratchpadActions();
  if (!state) throw new Error("ScratchpadProvider is required.");
  return { ...state, ...actions };
}

export function useOptionalScratchpadActions(): ScratchpadActions | null {
  return useContext(ActionsContext);
}

/** The document state, or null in the starter variant, which has no scratchpad. */
export function useOptionalScratchpadState(): ScratchpadState | null {
  return useContext(StateContext);
}
