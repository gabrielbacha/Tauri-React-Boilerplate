import { split, type SplitComponent } from "@/routes/lazy-modules";

import type { DemoSlug } from "./demo-route";

// Each guard reads import.meta.env.DEV itself, so a release build sees `false ? … : undefined` and drops the imports.

type Page = SplitComponent<object>;

export const DemoSidebar = import.meta.env.DEV ? split(() => import("./DemoSidebar")) : undefined;

export const DEMO_PAGE_MODULES: Record<DemoSlug, Page> | undefined = import.meta.env.DEV
  ? {
      overview: split(() => import("./pages/Overview")),
      analytics: split(() => import("./pages/Analytics")),
      customers: split(() => import("./pages/Customers")),
      projects: split(() => import("./pages/Projects")),
      team: split(() => import("./pages/Team")),
      activity: split(() => import("./pages/Activity")),
      status: split(() => import("./pages/Status")),
      integrations: split(() => import("./pages/Integrations")),
      developers: split(() => import("./pages/Developers")),
      billing: split(() => import("./pages/Billing")),
      settings: split(() => import("./pages/Settings")),
    }
  : undefined;
