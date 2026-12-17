import { describe, expect, it } from 'vitest'
import { formatFrenchDate, frenchDateToIso, isoToFrenchDate, parseFrenchDate, todayFrenchDate } from './frenchDate'

describe('parseFrenchDate', () => {
  it('reads a full month name', () => {
    expect(parseFrenchDate('06 juin 2026')).toBe(Date.UTC(2026, 5, 6))
  })

  it('reads an abbreviated month with an accent and a dot', () => {
    expect(parseFrenchDate('15 déc. 2026')).toBe(Date.UTC(2026, 11, 15))
  })

  it('returns NaN for a label it cannot read', () => {
    expect(parseFrenchDate('bientôt')).toBeNaN()
    expect(parseFrenchDate('12 brumaire 2026')).toBeNaN()
  })
})

describe('formatFrenchDate', () => {
  it('writes the label the blog already uses', () => {
    expect(formatFrenchDate(Date.UTC(2026, 11, 15))).toBe('15 déc. 2026')
    expect(formatFrenchDate(Date.UTC(2026, 5, 6))).toBe('06 juin 2026')
  })

  it('reads back what it writes', () => {
    const timestamp = Date.UTC(2026, 3, 28)

    expect(parseFrenchDate(formatFrenchDate(timestamp))).toBe(timestamp)
  })
})

describe('todayFrenchDate', () => {
  it('uses the local calendar day', () => {
    expect(todayFrenchDate(new Date(2026, 11, 16, 23, 30))).toBe('16 déc. 2026')
  })
})

describe('date input conversion', () => {
  it('turns a label into a date input value', () => {
    expect(frenchDateToIso('15 déc. 2026')).toBe('2026-12-15')
  })

  it('gives an empty value for an unreadable label', () => {
    expect(frenchDateToIso('à venir')).toBe('')
  })

  it('turns a date input value into a label', () => {
    expect(isoToFrenchDate('2026-05-12')).toBe('12 mai 2026')
  })

  it('keeps a cleared input empty', () => {
    expect(isoToFrenchDate('')).toBe('')
  })
})
