// Dates typed in the dashboard are French labels ("06 juin 2026", "15 déc. 2026").

const MONTH_INDEX: Record<string, number> = {
  janv: 0, janvier: 0,
  fevr: 1, fev: 1, fevrier: 1,
  mars: 2,
  avr: 3, avril: 3,
  mai: 4,
  juin: 5,
  juil: 6, juillet: 6,
  aout: 7,
  sept: 8, septembre: 8,
  oct: 9, octobre: 9,
  nov: 10, novembre: 10,
  dec: 11, decembre: 11,
}

const DATE_PATTERN = /^(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})$/
const ISO_DATE_LENGTH = 10

const labelFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** UTC timestamp of a French date label, or NaN when the label can't be read. */
export function parseFrenchDate(label: string): number {
  const match = withoutAccents(label.trim().toLowerCase()).match(DATE_PATTERN)
  if (!match) return Number.NaN
  const [, day, month, year] = match
  const monthIndex = MONTH_INDEX[month]
  return monthIndex === undefined ? Number.NaN : Date.UTC(Number(year), monthIndex, Number(day))
}

/** "15 déc. 2026" for a UTC timestamp. */
export function formatFrenchDate(timestamp: number): string {
  return labelFormatter.format(timestamp)
}

/** Today's label, in the visitor's own calendar day. */
export function todayFrenchDate(now = new Date()): string {
  return formatFrenchDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}

/** "2026-12-15" for a date input; empty when the label can't be read. */
export function frenchDateToIso(label: string): string {
  const timestamp = parseFrenchDate(label)
  return Number.isNaN(timestamp) ? '' : new Date(timestamp).toISOString().slice(0, ISO_DATE_LENGTH)
}

/** French label for a date input value ("2026-12-15"); empty when the input is cleared. */
export function isoToFrenchDate(iso: string): string {
  return iso ? formatFrenchDate(Date.parse(iso)) : ''
}

function withoutAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
