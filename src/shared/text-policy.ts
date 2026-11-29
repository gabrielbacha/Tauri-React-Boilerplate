/** Limits Rust enforces in `database::validate_text`: Unicode scalar values, plus a UTF-8 byte cap for bodies. */
export const TEXT_LIMITS = { maxTextUnits: 10_000, maxTextBytes: 40_000, maxTitleUnits: 255 } as const;

export function textWithinLimits(
  text: string,
  title = false,
  maxTextBytes: number = TEXT_LIMITS.maxTextBytes,
): boolean {
  const characters = [...text];
  // Reject lone UTF-16 surrogates; Rust strings cannot contain them.
  if (
    characters.some((character) => {
      const code = character.codePointAt(0)!;
      return code >= 0xd800 && code <= 0xdfff;
    })
  )
    return false;
  if (title) return characters.length <= TEXT_LIMITS.maxTitleUnits;
  return characters.length <= TEXT_LIMITS.maxTextUnits && new TextEncoder().encode(text).length <= maxTextBytes;
}
