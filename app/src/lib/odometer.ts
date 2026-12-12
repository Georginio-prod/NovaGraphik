export interface OdometerCell {
  /** Position counted from the right, so units keep their cell when the number grows. */
  key: string
  char: string
  /** Digit value for rolling cells; null for separators and other characters. */
  digit: number | null
}

const DIGIT_PATTERN = /^\d$/

/** Splits a formatted number ("125 000") into the cells of an odometer. */
export function toOdometerCells(text: string): OdometerCell[] {
  const chars = [...text]
  return chars.map((char, index) => ({
    key: String(chars.length - index),
    char,
    digit: DIGIT_PATTERN.test(char) ? Number(char) : null,
  }))
}
