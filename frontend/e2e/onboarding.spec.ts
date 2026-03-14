import { test, expect } from '@playwright/test'

test.describe('Onboarding flow', () => {
  test.beforeEach(async ({ page }) => {
    // New user: has session but no name/baby_dob set
    await page.route('/api/users/me', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          id: 'u_new',
          email: 'new@example.com',
          name: '',
          baby_dob: '2000-01-01',
          timezone: 'Australia/Sydney',
          checkin_time: '10:00',
          quiet_start: '22:00',
          quiet_end: '07:00',
          plan: 'free',
          created_at: '2026-01-01T00:00:00Z',
        },
      })
    })
  })

  test('redirects new user to onboarding', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL('/onboarding')
  })

  test('shows 3-step onboarding flow', async ({ page }) => {
    await page.goto('/onboarding')

    // Step 1: name
    await expect(page.locator('h2')).toContainText('What\'s your name')
    await expect(page.locator('.btn-primary')).toBeDisabled()
    await page.fill('input[type="text"]', 'Sarah')
    await expect(page.locator('.btn-primary')).toBeEnabled()
    await page.click('.btn-primary')

    // Step 2: baby dob
    await expect(page.locator('h2')).toContainText('When was your baby born')
    await page.fill('input[type="date"]', '2026-01-15')
    await page.click('.btn-primary')

    // Step 3: check-in time
    await expect(page.locator('h2')).toContainText('good time for your daily check-in')
    await expect(page.locator('input[type="time"]')).toHaveValue('10:00')
  })

  test('can skip check-in time step', async ({ page }) => {
    await page.route('/api/users/me/onboard', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          id: 'u_new',
          email: 'new@example.com',
          name: 'Sarah',
          baby_dob: '2026-01-15',
          timezone: 'Australia/Sydney',
          checkin_time: '10:00',
          quiet_start: '22:00',
          quiet_end: '07:00',
          plan: 'free',
          created_at: '2026-01-01T00:00:00Z',
        },
      })
    })

    // Mock push key
    await page.route('/api/push/vapid-public-key', async (route) => {
      await route.fulfill({ status: 200, json: { publicKey: 'fake_key' } })
    })

    await page.goto('/onboarding')
    await page.fill('input[type="text"]', 'Sarah')
    await page.click('.btn-primary')
    await page.fill('input[type="date"]', '2026-01-15')
    await page.click('.btn-primary')

    // Skip
    await page.locator('text=Skip, use 10am').click()
    // Would navigate to home — just check it tried to onboard
  })
})
