import { createRoute, redirect } from "@tanstack/react-router";

import { PLAYGROUND_PATH, validatePlaygroundSearch } from "@/playground/playground-route";
import { SHOWCASE_ENABLED } from "@/shared/features";
import { APP_ROUTES } from "@/shared/routes";

import DeferredSurface from "../components/common/DeferredSurface";
import StarterPage from "../pages/StarterPage";
import { validateSettingsSearch } from "../settings/settings-navigation";
import { RootRoute } from "./__root";
import { HomePage, SettingsPage as SettingsModule, split } from "./lazy-modules";

const ShowcasePage = HomePage.Component;
const SettingsPage = SettingsModule.Component;

const HomeRoute = createRoute({
  getParentRoute: () => RootRoute,
  path: APP_ROUTES.home.path,
  component: SHOWCASE_ENABLED
    ? () => (
        <DeferredSurface>
          <ShowcasePage />
        </DeferredSurface>
      )
    : StarterPage,
});

const SettingsRoute = createRoute({
  getParentRoute: () => RootRoute,
  path: APP_ROUTES.settings.path,
  validateSearch: validateSettingsSearch,
  component: () => (
    <DeferredSurface>
      <SettingsPage />
    </DeferredSurface>
  ),
});

// Development builds only: a release build replaces import.meta.env.DEV with false, which drops this import and its chunk.
const Playground = import.meta.env.DEV ? split(() => import("../playground/PlaygroundPage")) : undefined;

const PlaygroundRoute = createRoute({
  getParentRoute: () => RootRoute,
  path: PLAYGROUND_PATH,
  validateSearch: (search: Record<string, unknown>): { category?: string } =>
    import.meta.env.DEV ? validatePlaygroundSearch(search) : {},
  beforeLoad: () => {
    if (!Playground) throw redirect({ to: "/" });
  },
  component: () =>
    Playground ? (
      <DeferredSurface>
        <Playground.Component />
      </DeferredSurface>
    ) : null,
});

export const rootTree = RootRoute.addChildren([HomeRoute, SettingsRoute, PlaygroundRoute]);
