// The avatars and photos the demos show, bundled with the playground chunk rather than served from public/, so a
// release build carries none of them.
const FILES = import.meta.glob<string>("./media/**/*", { eager: true, query: "?url", import: "default" });

/** The URL of a playground image, by its path under src/playground/media. */
export function media(path: string): string {
  const url = FILES[`./media/${path}`];
  if (!url) throw new Error(`The playground has no image at media/${path}.`);
  return url;
}
