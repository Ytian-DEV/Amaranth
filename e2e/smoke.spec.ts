import { expect, test } from '@playwright/test';

test.describe('Amaranth smoke flows', () => {
  test('dev index lists fixture screens', async ({ page }) => {
    await page.goto('/dev');
    await expect(page.getByRole('heading', { level: 1, name: /Dev screens/i })).toBeVisible();
  });

  test('public home fixture renders without horizontal overflow', async ({ page }) => {
    await page.goto('/dev/home');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
  });

  test('article fixture renders reader controls and print button', async ({ page }) => {
    await page.goto('/dev/article');
    await expect(page.getByRole('button', { name: 'Increase text size' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Print article' })).toBeVisible();
    await page.getByRole('button', { name: 'Switch to dark reading mode' }).click();
    await expect(page.locator('article')).toHaveAttribute('data-reader-theme', 'dark');
  });

  test('salingkusog medal tally fixture renders', async ({ page }) => {
    await page.goto('/dev/salingkusog');
    await expect(page.locator('main')).toBeVisible();
  });

  test('admin login screen renders email and password fields', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page.getByRole('heading', { name: /Staff sign in/i })).toBeVisible();
    await expect(page.getByLabel(/Email/i)).toBeVisible();
    await expect(page.getByLabel(/Password/i)).toBeVisible();
  });

  test('unknown route renders 404', async ({ page }) => {
    await page.goto('/definitely-not-a-page');
    await expect(page.getByRole('heading', { name: /Page not found/i })).toBeVisible();
  });
});
