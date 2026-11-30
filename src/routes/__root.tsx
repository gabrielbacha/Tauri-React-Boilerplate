import { Outlet, createRootRoute, useBlocker, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { APP_ROUTES, restoreRoute } from "@/shared/routes";
import { notify } from "@/utils/notify";
import { focusFromScript } from "@/utils/script-focus";

import { useDirtyRegistry, useDirtySources } from "../context/DirtyStateContext";
import { SAVE_IN_PROGRESS, useOptionalScratchpadActions } from "../context/ScratchpadContext";
import BaseLayout from "../layouts/BaseLayout";
import { loadHomePage, loadSettingsPage, preloadLazyModules } from "./lazy-modules";
import { shouldBlockNavigation } from "./navigation-policy";

const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Show the window once the restored page has drawn. Rust keeps a new window hidden until then, so the
 * loading text, the default page and the default theme never flash before the saved ones.
 */
async function revealWhenDrawn(pathname: string): Promise<void> {
  await (pathname === APP_ROUTES.settings.path ? loadSettingsPage() : loadHomePage()).catch(() => undefined);
  // The bundled font loads from disk in milliseconds; waiting for it keeps the first paint from swapping fonts.
  await document.fonts.ready.catch(() => undefined);
  // One frame commits the page; the next one has painted it.
  await nextFrame();
  await nextFrame();
  await window.desktop.window.reveal().catch(() => undefined);
  preloadLazyModules();
}

export const RootRoute = createRootRoute({
  component: Root,
});

function Root() {
  const router = useRouter();
  const scratchpad = useOptionalScratchpadActions();
  const { currentSources } = useDirtyRegistry();
  const sources = useDirtySources();
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => shouldBlockNavigation(currentSources(), current.pathname, next.pathname),
    enableBeforeUnload: sources.length > 0,
    withResolver: true,
  });

  useEffect(() => {
    const unsubscribe = window.desktop.deepLinks.onIntent((intent) => {
      const destination = intent.route === "settings" ? APP_ROUTES.settings.path : APP_ROUTES.home.path;
      void router.navigate({ to: destination }).then(() => {
        if (intent.route !== "task" || router.state.location.pathname !== destination) return;
        requestAnimationFrame(() => {
          const element = document.getElementById(`task-${intent.taskId}`);
          if (!element) {
            notify.info("That task is no longer retained.");
            return;
          }
          focusFromScript(element, { preventScroll: true });
          element.scrollIntoView({
            // Follows the in-app Motion setting, which already folds in the system preference.
            behavior: document.documentElement.dataset.reducedMotion === "true" ? "instant" : "smooth",
          });
        });
      });
    });
    let active = true;
    let removeNavigation: (() => void) | undefined;
    void Promise.all([window.desktop.ready(), window.desktop.window.getSession()])
      .then(async ([, saved]) => {
        if (!active) return;
        if (saved.route !== router.state.location.pathname) await router.navigate({ to: saved.route });
        if (!active) return;
        await revealWhenDrawn(router.state.location.pathname);
        if (!active) return;
        removeNavigation = router.subscribe("onResolved", () => {
          void window.desktop.window
            .setSession({
              route: restoreRoute(router.state.location.pathname),
            })
            .catch(() => notify.error("Unable to remember this window's page. It reopens on the workspace next time."));
        });
        await window.desktop.deepLinks.ready();
      })
      .catch(() => {
        notify.error("Unable to reopen this window's last page. Continue from the workspace.");
        void revealWhenDrawn(router.state.location.pathname);
      });
    return () => {
      active = false;
      unsubscribe();
      removeNavigation?.();
    };
  }, [router]);

  return (
    <>
      <BaseLayout>
        <Outlet />
      </BaseLayout>
      <ConfirmDialog
        open={blocker.status === "blocked"}
        title="Leave with unsaved changes?"
        description={
          sources.includes(SAVE_IN_PROGRESS)
            ? "A document save is still in progress. Stay here until it finishes, or leave and discard your changes."
            : "This window has unsaved changes. Stay here to save them, or leave and discard them."
        }
        cancelLabel="Stay here"
        confirmLabel="Discard changes and leave"
        destructive
        onCancel={() => {
          if (blocker.status === "blocked") blocker.reset();
        }}
        onConfirm={() => {
          if (blocker.status === "blocked") {
            scratchpad?.discardDraft();
            blocker.proceed();
          }
        }}
      />
    </>
  );
}
