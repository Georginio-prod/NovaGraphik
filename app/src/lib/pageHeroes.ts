import { wrapIndex } from './hero'

// Pure helpers behind the page heroes (blog deck, partner orbits, FAQ chat,
// promotion ribbons, contact clock). Each page hero brings its own motion, on
// the shared PageHero frame.

/** Charter surfaces a page hero can be painted with. */
export type PageHeroSurface = 'marine' | 'encre' | 'sarcelle' | 'sarcelle-profonde' | 'nuit'

/** How many places `index` sits behind the front card of a deck led by `activeIndex`. */
export function deckDepth(index: number, activeIndex: number, count: number): number {
  return wrapIndex(index - activeIndex, count)
}

/** Angles (degrees) spreading `count` items evenly on a circle, the first one at the top. */
export function orbitAngles(count: number, offsetDegrees = 0): number[] {
  const TOP = -90
  const step = 360 / Math.max(count, 1)
  return Array.from({ length: count }, (_, index) => TOP + offsetDegrees + step * index)
}

export interface Orbits<T> {
  inner: T[]
  outer: T[]
}

/** Fills the inner orbit first, then the outer one; whatever is left stays off the orbits. */
export function splitOrbits<T>(items: T[], innerCapacity: number, outerCapacity: number): Orbits<T> {
  return {
    inner: items.slice(0, innerCapacity),
    outer: items.slice(innerCapacity, innerCapacity + outerCapacity),
  }
}

const WORD_SEPARATOR = /\s+/

/** Up to two capital letters standing in for a missing logo ("Atelier Sahel" → "AS"). */
export function initials(name: string): string {
  return name
    .trim()
    .split(WORD_SEPARATOR)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toLocaleUpperCase('fr-FR'))
    .join('')
}

const SENTENCE_END = /^(.+?[.!?])(\s|$)/s
const ELLIPSIS = '…'

/** The opening sentence of `text`, cut after a whole word when it runs past `maxLength`. */
export function leadSentence(text: string, maxLength: number): string {
  const trimmed = text.trim()
  const sentence = SENTENCE_END.exec(trimmed)?.[1] ?? trimmed
  if (sentence.length <= maxLength) return sentence

  const cut = sentence.slice(0, maxLength)
  const lastSpace = cut.lastIndexOf(' ')
  const wholeWords = lastSpace > 0 ? cut.slice(0, lastSpace) : cut
  return `${wholeWords.replace(/[\s,;:]+$/, '')}${ELLIPSIS}`
}

/** Distinct non-empty `words`, repeated in order until the ribbon holds at least `minCount`. */
export function fillRibbon(words: string[], minCount: number): string[] {
  const distinct = [...new Set(words.map((word) => word.trim()).filter(Boolean))]
  if (!distinct.length) return []
  const rounds = Math.ceil(minCount / distinct.length)
  return Array.from({ length: rounds }, () => distinct).flat()
}

export interface ClockParts {
  hours: string
  minutes: string
}

/** Hours and minutes of `date` on a 24-hour clock in `timeZone` ("Africa/Lome"). */
export function clockParts(date: Date, timeZone: string): ClockParts {
  const parts = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone })
    .formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '00'
  return { hours: part('hour'), minutes: part('minute') }
}
