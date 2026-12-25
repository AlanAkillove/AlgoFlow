import { describe, it, expect } from 'vitest'
import { parseTotalSlides } from './export'

describe('parseTotalSlides', () => {
  it('reads the total slide count from the page indicator', () => {
    expect(parseTotalSlides('1 / 12')).toBe(12)
    expect(parseTotalSlides('3/4')).toBe(4)
    expect(parseTotalSlides('  10 / 23 ')).toBe(23)
  })

  it('falls back when the indicator is missing or malformed', () => {
    expect(parseTotalSlides(null, 3)).toBe(3)
    expect(parseTotalSlides(undefined, 2)).toBe(2)
    expect(parseTotalSlides('no numbers here', 5)).toBe(5)
    expect(parseTotalSlides('1 / 0', 4)).toBe(4)
  })

  it('defaults to 1 without an indicator or fallback', () => {
    expect(parseTotalSlides(null)).toBe(1)
  })
})
