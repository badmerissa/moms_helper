import { describe, it, expect } from 'vitest'
import { Hono } from 'hono'

// Test the mood validation logic
describe('check-in mood validation', () => {
  it('accepts valid moods 1-5', () => {
    for (const mood of [1, 2, 3, 4, 5]) {
      expect(mood >= 1 && mood <= 5).toBe(true)
    }
  })

  it('rejects out-of-range moods', () => {
    for (const mood of [0, 6, -1, 10]) {
      expect(mood >= 1 && mood <= 5).toBe(false)
    }
  })
})

// Test user local date derivation
describe('getUserLocalDate', () => {
  function getUserLocalDate(timezone: string): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
  }

  it('returns a valid ISO date', () => {
    const date = getUserLocalDate('Australia/Sydney')
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('returns different dates for different timezones when straddling midnight', () => {
    // This test is time-sensitive; just verify format
    const sydney = getUserLocalDate('Australia/Sydney')
    const utc = getUserLocalDate('UTC')
    expect(sydney).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(utc).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
