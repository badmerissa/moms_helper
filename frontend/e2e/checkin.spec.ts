import { test, expect, type Page } from '@playwright/test'

async function mockAuthenticatedUser(page: Page) {
  await page.route('/api/users/me', async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        id: 'u_test',
        email: 'sarah@example.com',
        name: 'Sarah',
        baby_dob: '2026-01-01',
        timezone: 'Australia/Sydney',
        checkin_time: '10:00',
        quiet_start: '22:00',
        quiet_end: '07:00',
        plan: 'free',
        created_at: '2026-01-01T00:00:00Z',
      },
    })
  })

  await page.route('/api/check-ins', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ status: 200, json: [] })
    } else {
      await route.fulfill({
        status: 201,
        json: {
          id: 'ci_test',
          user_id: 'u_test',
          date: new Date().toISOString().split('T')[0],
          mood: 4,
          note: null,
          created_at: new Date().toISOString(),
        },
      })
    }
  })

  await page.route('/api/reminders', async (route) => {
    await route.fulfill({
      status: 200,
      json: [
        { id: 'r_1', user_id: 'u_test', type: 'water', label: 'drink water', time: '09:00', days: '1111111', active: 1, created_at: '' },
        { id: 'r_2', user_id: 'u_test', type: 'medication', label: 'your medication', time: '09:00', days: '1111111', active: 1, created_at: '' },
      ],
    })
  })
}

test.describe('Check-in flow', () => {
  test('shows check-in prompt on home when not checked in', async ({ page }) => {
    await mockAuthenticatedUser(page)
    await page.route('/api/appointments', async (route) => route.fulfill({ status: 200, json: [] }))
    await page.goto('/')
    await expect(page.locator('.hero-card')).toContainText('How are you feeling today')
  })

  test('completes check-in flow in 3 steps', async ({ page }) => {
    await mockAuthenticatedUser(page)
    await page.goto('/checkin')

    // Step 1: mood
    await expect(page.locator('h2')).toContainText('How are you feeling')
    await page.locator('.mood-btn').nth(3).click()  // "Good"
    await page.locator('.btn-primary').click()

    // Step 2: nudges
    await expect(page.locator('text=Had some water today')).toBeVisible()
    await page.locator('.nudge-btn.yes').first().click()
    await page.locator('.btn-primary').click()

    // Step 3: note (skip)
    await expect(page.locator('text=Anything you want to get off your chest')).toBeVisible()
    await page.locator('text=Skip, I\'m done').click()

    // Completion
    await expect(page.locator('text=Thank you for checking in')).toBeVisible()
  })

  test('shows affirmation after check-in', async ({ page }) => {
    await mockAuthenticatedUser(page)

    // Already checked in
    await page.route('/api/check-ins', async (route) => {
      const today = new Date().toISOString().split('T')[0]
      await route.fulfill({
        status: 200,
        json: [{ id: 'ci_1', user_id: 'u_test', date: today, mood: 4, note: null, created_at: '' }],
      })
    })

    await page.goto('/checkin')
    await expect(page.locator('text=You\'ve already checked in today')).toBeVisible()
  })
})
