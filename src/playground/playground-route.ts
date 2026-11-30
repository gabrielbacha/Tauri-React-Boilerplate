import { PLAYGROUND_CATEGORIES } from "./catalog";

/**
 * The playground shows every free Arc UI component, in development builds only. Callers test `import.meta.env.DEV`
 * themselves, not a constant from here: Vite replaces it with `false` in a release build, which then drops the route,
 * the sidebar entry and the playground chunks. A constant imported from another module would keep them.
 */
export const PLAYGROUND_PATH = "/playground";
export const PLAYGROUND_LABEL = "Playground";

export function validatePlaygroundSearch(search: Record<string, unknown>): { category: string } {
  const category = PLAYGROUND_CATEGORIES.find((item) => item.id === search.category)?.id;
  return { category: category ?? PLAYGROUND_CATEGORIES[0].id };
}
