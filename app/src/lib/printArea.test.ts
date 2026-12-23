import { describe, expect, it } from 'vitest'
import { MAX_SIDE_CM, billedSquareMeters, formatPrintSize, formatSide, parseSide } from './printArea'

describe('parseSide', () => {
  it('reads metres with a comma or a point, and centimetres', () => {
    expect([parseSide('1,5', 'm'), parseSide('1.5', 'm'), parseSide(' 45 ', 'cm')]).toEqual([150, 150, 45])
  })

  it('refuses what is not a length', () => {
    expect(['', '0', '-2', 'abc', '1,5,2'].map((text) => parseSide(text, 'm'))).toEqual([null, null, null, null, null])
  })

  it('stays between one centimetre and fifty metres', () => {
    expect([parseSide('0,001', 'm'), parseSide('900', 'm')]).toEqual([1, MAX_SIDE_CM])
  })
})

describe('surfaces', () => {
  it('counts every copy and bills one square metre at least', () => {
    expect(billedSquareMeters({ widthCm: 300, heightCm: 200, isCut: false }, 2)).toBe(12)
    expect(billedSquareMeters({ widthCm: 10, heightCm: 10, isCut: false }, 5)).toBe(1)
  })

  it('writes sizes in the language of the visitor', () => {
    const job = { widthCm: 150, heightCm: 90, isCut: false }
    const sizes = [formatPrintSize(job, 'fr'), formatPrintSize(job, 'en')].map((size) => size.replace(/\u00a0/g, ' '))
    expect([...sizes, formatSide(150, 'cm', 'fr')]).toEqual(['1,5 × 0,9 m', '1.5 × 0.9 m', '150'])
  })
})
