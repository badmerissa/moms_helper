import { describe, it, expect } from 'vitest'

// Replicate the quiet-hours logic for unit testing
function isQuietHours(currentTime: string, quietStart: string, quietEnd: string): boolean {
  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  const current = toMinutes(currentTime)
  const start = toMinutes(quietStart)
  const end = toMinutes(quietEnd)

  if (start > end) {
    return current >= start || current < end
  }
  return current >= start && current < end
}

describe('isQuietHours', () => {
  // Standard overnight quiet period: 22:00 – 07:00
  it('suppresses at 22:00 (inclusive start)', () => {
    expect(isQuietHours('22:00', '22:00', '07:00')).toBe(true)
  })

  it('suppresses at 23:59', () => {
    expect(isQuietHours('23:59', '22:00', '07:00')).toBe(true)
  })

  it('suppresses at 00:00 (midnight)', () => {
    expect(isQuietHours('00:00', '22:00', '07:00')).toBe(true)
  })

  it('suppresses at 06:59', () => {
    expect(isQuietHours('06:59', '22:00', '07:00')).toBe(true)
  })

  it('allows at 07:00 (exclusive end)', () => {
    expect(isQuietHours('07:00', '22:00', '07:00')).toBe(false)
  })

  it('allows at 10:00', () => {
    expect(isQuietHours('10:00', '22:00', '07:00')).toBe(false)
  })

  it('allows at 21:59', () => {
    expect(isQuietHours('21:59', '22:00', '07:00')).toBe(false)
  })

  // Non-wrapping quiet period
  it('handles non-wrapping period (e.g. 12:00 – 13:00)', () => {
    expect(isQuietHours('12:00', '12:00', '13:00')).toBe(true)
    expect(isQuietHours('12:30', '12:00', '13:00')).toBe(true)
    expect(isQuietHours('13:00', '12:00', '13:00')).toBe(false)
    expect(isQuietHours('11:59', '12:00', '13:00')).toBe(false)
  })
})
