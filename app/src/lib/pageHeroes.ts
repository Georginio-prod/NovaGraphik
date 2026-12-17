import { wrapIndex } from './hero'

// Pure helpers behind the page heroes (blog deck, FAQ chat, contact clock).
// Each page hero brings its own motion, on the shared PageHero frame.

/** Charter surfaces a page hero can be painted with. */
export type PageHeroSurface = 'marine' | 'encre' | 'sarcelle' | 'sarcelle-profonde' | 'nuit'

/** How many places `index` sits behind the front card of a deck led by `activeIndex`. */
export function deckDepth(index: number, activeIndex: number, count: number): number {
  return wrapIndex(index - activeIndex, count)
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
