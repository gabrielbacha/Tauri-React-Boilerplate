/**
 * A copy of Arc's Northstar demo (https://uiarc.dev/demo/overview) built from the app's own shell and the free Arc
 * components, to try the look on real screens. Development builds only: Vite replaces `import.meta.env.DEV` with
 * `false` in a release build, which drops the route, the sidebar entry and the demo chunks.
 */
export const DEMO_ENABLED = import.meta.env.DEV;
export const DEMO_PREFIX = "/demo";
export const DEMO_LABEL = "Northstar demo";

export const DEMO_PAGES = [
  { slug: "overview", label: "Overview" },
  { slug: "analytics", label: "Analytics" },
  { slug: "customers", label: "Customers" },
  { slug: "projects", label: "Projects" },
  { slug: "team", label: "Team" },
  { slug: "activity", label: "Activity" },
  { slug: "status", label: "Status" },
  { slug: "integrations", label: "Integrations" },
  { slug: "developers", label: "Developers" },
  { slug: "billing", label: "Billing" },
  { slug: "settings", label: "Settings" },
] as const;

export type DemoSlug = (typeof DEMO_PAGES)[number]["slug"];

export const isDemoSlug = (value: string): value is DemoSlug => DEMO_PAGES.some((page) => page.slug === value);

export const isDemoPath = (pathname: string): boolean =>
  DEMO_ENABLED && (pathname === DEMO_PREFIX || pathname.startsWith(`${DEMO_PREFIX}/`));

export const demoSlug = (pathname: string): DemoSlug => {
  const slug = pathname.slice(DEMO_PREFIX.length + 1);
  return isDemoSlug(slug) ? slug : "overview";
};

/** The header title. Overview greets, as the demo's does. */
export function demoTitle(pathname: string, hour = new Date().getHours()): string {
  const slug = demoSlug(pathname);
  if (slug !== "overview") return DEMO_PAGES.find((page) => page.slug === slug)?.label ?? "Overview";
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return `Good ${part}, Emma`;
}
