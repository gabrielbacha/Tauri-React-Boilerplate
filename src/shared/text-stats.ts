const words = new Intl.Segmenter(undefined, { granularity: "word" });
const encoder = new TextEncoder();

export interface TextStats {
  words: number;
  /** Unicode scalar values, the unit `TEXT_LIMITS.maxTextUnits` counts. */
  characters: number;
  lines: number;
  bytes: number;
  /** Whole minutes at 230 words a minute, at least 1 for any text. */
  readingMinutes: number;
}

/** Counts for the details panel. Words follow the language rules of `Intl.Segmenter`, not spaces. */
export function textStats(text: string): TextStats {
  let wordCount = 0;
  for (const segment of words.segment(text)) if (segment.isWordLike) wordCount++;
  return {
    words: wordCount,
    characters: [...text].length,
    lines: text ? text.split("\n").length : 0,
    bytes: encoder.encode(text).length,
    readingMinutes: wordCount ? Math.max(1, Math.round(wordCount / 230)) : 0,
  };
}
