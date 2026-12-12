import { describe, expect, it } from 'vitest'
import { toOdometerCells } from './odometer'

describe('toOdometerCells', () => {
  it('reads digits and keeps separators as plain cells', () => {
    expect(toOdometerCells('7 5')).toEqual([
      { key: '3', char: '7', digit: 7 },
      { key: '2', char: ' ', digit: null },
      { key: '1', char: '5', digit: 5 },
    ])
  })

  it('keeps the units in the same cell when the number gains a digit', () => {
    const before = toOdometerCells('75 000').map(({ key, char }) => `${key}:${char}`)
    const after = toOdometerCells('125 000').map(({ key, char }) => `${key}:${char}`)
    expect(after.slice(-6)).toEqual(['6:2', '5:5', '4: ', '3:0', '2:0', '1:0'])
    expect(before).toEqual(['6:7', '5:5', '4: ', '3:0', '2:0', '1:0'])
  })

  it('returns no cell for an empty text', () => {
    expect(toOdometerCells('')).toEqual([])
  })
})
