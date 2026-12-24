const NO_BREAK_SPACE = '\u00a0'

/**
 * Keeps French double punctuation on the line of its word: no line break before
 * "?", "!", ":", ";" and "»", nor after "«".
 */
export function bindPunctuation(text: string): string {
  return text.replace(/ (?=[?!:;»])/g, NO_BREAK_SPACE).replace(/« /g, `«${NO_BREAK_SPACE}`)
}
