import styles from "./tw.module.css";

type ClassValue = string | false | null | undefined;

const classes = styles as Record<string, string | undefined>;

/**
 * Maps the Tailwind class names the playground demos use to the classes in tw.module.css. Characters a class name
 * cannot hold become underscores ("gap-1.5" is gap-1_5). Development warns about a name the module lacks.
 */
export function tw(...values: ClassValue[]): string {
  const names: string[] = [];
  for (const value of values) {
    if (!value) continue;
    for (const token of value.split(/\s+/)) {
      if (!token) continue;
      const name = classes[token.replace(/[^a-zA-Z0-9_-]/g, "_")];
      if (name) names.push(name);
      else if (import.meta.env.DEV) console.warn(`tw.module.css has no class for "${token}".`);
    }
  }
  return names.join(" ");
}
