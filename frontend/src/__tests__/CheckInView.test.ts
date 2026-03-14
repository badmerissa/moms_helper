import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

// Helper to create a fresh pinia with mocked stores
beforeEach(() => {
  setActivePinia(createPinia())
})

// Mood validation unit tests (framework-independent)
describe('mood options', () => {
  const moodOptions = [
    { value: 1, label: 'Struggling' },
    { value: 2, label: 'Low' },
    { value: 3, label: 'Okay' },
    { value: 4, label: 'Good' },
    { value: 5, label: 'Really good' },
  ]

  it('has exactly 5 mood options', () => {
    expect(moodOptions).toHaveLength(5)
  })

  it('covers the full range 1-5', () => {
    const values = moodOptions.map((m) => m.value)
    expect(Math.min(...values)).toBe(1)
    expect(Math.max(...values)).toBe(5)
  })

  it('all values are unique', () => {
    const values = moodOptions.map((m) => m.value)
    expect(new Set(values).size).toBe(values.length)
  })
})

describe('postpartum week calculation', () => {
  function calculateWeek(babyDob: string): number {
    const dob = new Date(babyDob)
    const now = new Date()
    const days = Math.floor((now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24))
    return Math.floor(days / 7) + 1
  }

  it('calculates week 1 for a newborn', () => {
    const today = new Date().toISOString().split('T')[0]
    expect(calculateWeek(today)).toBe(1)
  })

  it('calculates week 8 for a 7-week-old baby', () => {
    const dob = new Date()
    dob.setDate(dob.getDate() - 49) // 7 weeks ago
    expect(calculateWeek(dob.toISOString().split('T')[0])).toBe(8)
  })
})
