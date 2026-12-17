import { test, expect } from '@playwright/test';

test('home navbar RealHouz wordmark, fixed header positioning, inline Sign In gating, and Buy dropdown pages', async ({ page }) => {
  await page.goto('/');

  // 1. Brand wordmark "RealHouz" with #0E8C84 only on "Houz"
  const houzSpan = page.locator('header .realhouz-houz').first();
  await expect(houzSpan).toHaveText('Houz');
  const houzColor = await houzSpan.evaluate((el) => getComputedStyle(el).color);
  expect(houzColor).toBe('rgb(14, 140, 132)');

  const realSpan = page.locator('header .realhouz-wordmark > span').first();
  await expect(realSpan).toHaveText('Real');
  const realColor = await realSpan.evaluate((el) => getComputedStyle(el).color);
  expect(realColor).not.toBe('rgb(14, 140, 132)');

  const headerPosition = await page.locator('header').first().evaluate((el) => getComputedStyle(el).position);
  expect(headerPosition).toBe('fixed');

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
  await page.setViewportSize({ width: 1440, height: 900 });
  const homeLogoBox = await page.locator('header img').first().boundingBox();
  const homeWordmarkBox = await page.locator('header .realhouz-wordmark').first().boundingBox();
  const homeBuyBox = await page.getByRole('button', { name: 'Buy', exact: true }).boundingBox();
  const homeNavBox = await page.locator('header nav').boundingBox();
  await page.getByRole('button', { name: /Continue as demo buyer/ }).click();
  await expect(page).toHaveURL(/\/discover$/);

  // Verify fixed navbar, logo, wordmark and nav position across tabs
  const discoverPosition = await page.locator('header').first().evaluate((el) => getComputedStyle(el).position);
  expect(discoverPosition).toBe('fixed');
  const discoverLogoBox = await page.locator('header img').first().boundingBox();
  const discoverWordmarkBox = await page.locator('header .realhouz-wordmark').first().boundingBox();
  const discoverBuyBox = await page.getByRole('button', { name: 'Buy', exact: true }).boundingBox();
  const discoverNavBox = await page.locator('header nav').boundingBox();
  expect(Math.abs((homeLogoBox?.x ?? 0) - (discoverLogoBox?.x ?? 0))).toBeLessThanOrEqual(2);
  expect(Math.abs((homeLogoBox?.y ?? 0) - (discoverLogoBox?.y ?? 0))).toBeLessThanOrEqual(2);
  expect(Math.abs((homeWordmarkBox?.x ?? 0) - (discoverWordmarkBox?.x ?? 0))).toBeLessThanOrEqual(2);
  expect(Math.abs((homeBuyBox?.x ?? 0) - (discoverBuyBox?.x ?? 0))).toBeLessThanOrEqual(2);
  expect(Math.abs((homeNavBox?.y ?? 0) - (discoverNavBox?.y ?? 0))).toBeLessThanOrEqual(2);
  expect(Math.abs((homeNavBox?.height ?? 0) - (discoverNavBox?.height ?? 0))).toBeLessThanOrEqual(2);

  // 5. Discover page has left inputs and animated video showcase + real images
  await expect(page.getByLabel('Property discovery filters')).toBeVisible();
  await expect(page.locator('.discover-page video')).toBeVisible();

  // 6. Buy dropdown has Buy plots and Buy villas separate pages with full non-compressed menu spacing
  await page.getByRole('button', { name: 'Buy', exact: true }).click();
  const buyPlotsItem = page.getByRole('menuitem', { name: /Buy plots/i });
  const buyPlotsStyles = await buyPlotsItem.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      paddingTop: parseFloat(cs.paddingTop),
      paddingLeft: parseFloat(cs.paddingLeft),
      width: el.getBoundingClientRect().width,
    };
  });
  expect(buyPlotsStyles.paddingTop).toBeGreaterThanOrEqual(8);
  expect(buyPlotsStyles.paddingLeft).toBeGreaterThanOrEqual(12);
  expect(buyPlotsStyles.width).toBeGreaterThanOrEqual(210);
  await buyPlotsItem.click();
  await expect(page).toHaveURL(/\/plots$/);
  await expect(page.getByRole('heading', { name: /Your next chapter starts here/i })).toBeVisible();

  await page.getByRole('button', { name: 'Buy', exact: true }).click();
  await page.getByRole('menuitem', { name: /Buy villas/i }).click();
  await expect(page).toHaveURL(/\/villas$/);
  await expect(page.getByRole('heading', { name: /Find a place that feels like you/i })).toBeVisible();
});
