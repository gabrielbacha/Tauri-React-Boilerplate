import { createRoute, redirect } from "@tanstack/react-router";

import { isDemoSlug } from "@/demo/demo-route";
import { DEMO_PAGE_MODULES } from "@/demo/lazy";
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

// The Northstar demo, in development builds only: a release build has no page modules and sends the route home.
const DemoRoute = createRoute({
  getParentRoute: () => RootRoute,
  path: "/demo/$page",
  beforeLoad: ({ params }) => {
    if (!DEMO_PAGE_MODULES) throw redirect({ to: "/" });
    if (!isDemoSlug(params.page)) throw redirect({ to: "/demo/$page", params: { page: "overview" } });
  },
  component: function DemoPage() {
    const { page } = DemoRoute.useParams();
    const Page = DEMO_PAGE_MODULES && isDemoSlug(page) ? DEMO_PAGE_MODULES[page].Component : null;
    return Page ? (
      <DeferredSurface>
        <Page />
      </DeferredSurface>
    ) : null;
  },
});

export const rootTree = RootRoute.addChildren([HomeRoute, SettingsRoute, PlaygroundRoute, DemoRoute]);
