import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('h1')).toContainText('Moms Helper')
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('button.btn-primary')).toContainText('Send my sign-in link')
  })

  test('magic link form validates email', async ({ page }) => {
    await page.goto('/login')
    const btn = page.locator('button.btn-primary')
    await expect(btn).toBeDisabled()

    await page.fill('input[type="email"]', 'test@example.com')
    await expect(btn).toBeEnabled()
  })

  test('shows sent confirmation after form submission', async ({ page }) => {
    // Mock the API response
    await page.route('/api/auth/magic-link', async (route) => {
      await route.fulfill({ status: 200, json: { message: 'Magic link sent' } })
    })

    await page.goto('/login')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.click('button.btn-primary')
    await expect(page.locator('text=Check your inbox')).toBeVisible()
  })

  test('redirects logged-in user away from login', async ({ page }) => {
    // Mock authenticated user
    await page.route('/api/users/me', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          id: 'u_test',
          email: 'test@example.com',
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

    await page.goto('/login')
    await expect(page).toHaveURL('/')
  })
})
