import { test, expect } from '@playwright/test';

test('home navbar Buildvista wordmark, inline Sign In gating, and Buy dropdown pages', async ({ page }) => {
  await page.goto('/');

  // 1. Brand wordmark "Buildvista" with #0E8C84 only on "vista"
  const vistaSpan = page.locator('header .buildvista-vista').first();
  await expect(vistaSpan).toHaveText('vista');
  const vistaColor = await vistaSpan.evaluate((el) => getComputedStyle(el).color);
  expect(vistaColor).toBe('rgb(14, 140, 132)');

  const buildSpan = page.locator('header .buildvista-wordmark > span').first();
  await expect(buildSpan).toHaveText('Build');
  const buildColor = await buildSpan.evaluate((el) => getComputedStyle(el).color);
  expect(buildColor).not.toBe('rgb(14, 140, 132)');

  // 2. Clicking Sign In opens dialog on the home page itself without routing to /auth
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'User', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole('button', { name: 'Close modal' }).click();

  // 3. Before signing in, clicking Discover opens the Sign In dialog on home
  await page.getByRole('link', { name: 'Discover' }).first().click();
  await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

  // 4. Signing in as demo buyer proceeds to /discover
  await page.getByRole('button', { name: /Continue as demo buyer/ }).click();
  await expect(page).toHaveURL(/\/discover$/);

  // 5. Discover page has left inputs and animated video showcase + real images
  await expect(page.getByLabel('Property discovery filters')).toBeVisible();
  await expect(page.locator('.discover-page video')).toBeVisible();

  // 6. Buy dropdown has Buy plots and Buy villas separate pages
  await page.getByRole('button', { name: 'Buy', exact: true }).click();
  await page.getByRole('menuitem', { name: /Buy plots/i }).click();
  await expect(page).toHaveURL(/\/plots$/);
  await expect(page.getByRole('heading', { name: /Your next chapter starts here/i })).toBeVisible();

  await page.getByRole('button', { name: 'Buy', exact: true }).click();
  await page.getByRole('menuitem', { name: /Buy villas/i }).click();
  await expect(page).toHaveURL(/\/villas$/);
  await expect(page.getByRole('heading', { name: /Find a place that feels like you/i })).toBeVisible();
});
