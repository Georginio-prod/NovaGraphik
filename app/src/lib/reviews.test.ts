import { describe, expect, it } from 'vitest'
import type { NewReview } from './api'
import { averageRating, cleanReview, initialsOf, invalidReviewFields, shortestTurn } from './reviews'

function review(overrides: Partial<NewReview> = {}): NewReview {
  return {
    author_name: 'Afi Mensah',
    author_role: 'Gérante, Boutique Akwaba',
    rating: 5,
    message: 'Un logo superbe, livré en avance.',
    ...overrides,
  }
}

describe('invalidReviewFields', () => {
  it('accepts a complete review', () => {
    expect(invalidReviewFields(review())).toEqual([])
  })

  it('accepts a review without a role', () => {
    expect(invalidReviewFields(review({ author_role: '' }))).toEqual([])
  })

  it('refuses a name made of spaces', () => {
    expect(invalidReviewFields(review({ author_name: '   ' }))).toEqual(['author_name'])
  })

  it('refuses a review without a rating', () => {
    expect(invalidReviewFields(review({ rating: 0 }))).toEqual(['rating'])
  })

  it('refuses a rating above five stars', () => {
    expect(invalidReviewFields(review({ rating: 6 }))).toEqual(['rating'])
  })

  it('counts the message without its surrounding spaces', () => {
    expect(invalidReviewFields(review({ message: '   Très bien   ' }))).toEqual(['message'])
  })

  it('refuses a message over 1000 characters', () => {
    expect(invalidReviewFields(review({ message: 'a'.repeat(1001) }))).toEqual(['message'])
  })
})

describe('cleanReview', () => {
  it('trims every text', () => {
    expect(cleanReview(review({ author_name: ' Afi ', author_role: ' Gérante ', message: ' Bravo à toute l’équipe ' }))).toEqual({
      author_name: 'Afi',
      author_role: 'Gérante',
      rating: 5,
      message: 'Bravo à toute l’équipe',
    })
  })
})

describe('averageRating', () => {
  it('is 0 without reviews', () => {
    expect(averageRating([])).toBe(0)
  })

  it('rounds to one decimal', () => {
    expect(averageRating([{ rating: 5 }, { rating: 5 }, { rating: 4 }])).toBe(4.7)
  })
})

describe('initialsOf', () => {
  it('takes the first and last names', () => {
    expect(initialsOf('Afi Ama Mensah')).toBe('AM')
  })

  it('takes one letter from a single name', () => {
    expect(initialsOf(' nova ')).toBe('N')
  })
})

describe('shortestTurn', () => {
  it('turns forward to the next place', () => {
    expect(shortestTurn(0, 1, 6)).toBe(1)
  })

  it('turns back across the start of the ring', () => {
    expect(shortestTurn(0, 5, 6)).toBe(-1)
  })

  it('turns forward from the last place to the first', () => {
    expect(shortestTurn(5, 0, 6)).toBe(1)
  })

  it('does not turn on an empty ring', () => {
    expect(shortestTurn(0, 3, 0)).toBe(0)
  })
})
