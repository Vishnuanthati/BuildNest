import { test, expect } from '@playwright/test';

test('Projects dropdown, Create Your Project studio, and Compare Properties workflow', async ({ page }) => {
  await page.goto('/');

  // 1. Verify Compare tab appears immediately before Projects tab
  const navText = await page.locator('header nav').innerText();
  expect(navText.indexOf('Compare')).toBeGreaterThan(-1);
  expect(navText.indexOf('Projects')).toBeGreaterThan(navText.indexOf('Compare'));
  expect(navText).not.toContain('My Projects');

  // 2. Sign in via demo buyer so Home route links proceed
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByRole('button', { name: /Continue as demo buyer/ }).click();

  // 3. Hover Projects to reveal Create Your Project dropdown, then click it
  await page.getByRole('link', { name: 'Projects', exact: true }).hover();
  const createItem = page.getByRole('menuitem', { name: /Create Your Project/i });
  await expect(createItem).toBeVisible();
  await createItem.click();
  await expect(page).toHaveURL(/\/create-project$/);
  await expect(page.getByRole('heading', { name: 'Create Your Project' })).toBeVisible();

  // 4. Generate 2D & 3D design
  await page.getByRole('button', { name: /Generate My Building Design/i }).click();
  await expect(page.getByRole('img', { name: /2D floor plan/i })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: /Edit Design/i })).toBeVisible();

  // 5. Apply AI natural-language edit and verify Undo/Redo/Finalize
  await page.getByLabel('Natural language AI design edit command').fill('Change the building colour to cream and brown.');
  await page.getByRole('button', { name: /Apply AI Command/i }).click();
  await expect(page.getByText(/cream and brown/i).first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: /Finalize Design/i }).click();
  await expect(page.getByText(/Smart Cost, Material & Workforce Report/i)).toBeVisible();
  await expect(page.getByText(/13-Phase Construction Schedule/i)).toBeVisible();

  // 6. Future Expansion Planner tab
  await page.getByRole('button', { name: /Future Expansion Planner/i }).click();
  await expect(page.getByText(/Engineering Verification Required/i)).toBeVisible();

  // 7. Navigate to Compare tab and verify empty state + Explore Plots 3+ comparison
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(page.getByRole('heading', { name: 'Compare Properties' })).toBeVisible();
  const clearBtn = page.getByRole('button', { name: 'Clear All' });
  if (await clearBtn.isVisible().catch(() => false)) {
    await clearBtn.click();
  }
  await expect(page.getByText('No properties selected for comparison.')).toBeVisible();

  await page.getByRole('button', { name: 'Explore Plots' }).click();
  const addBtns = page.getByRole('button', { name: 'Add to Compare' });
  await addBtns.nth(0).click();
  await addBtns.nth(0).click();
  await addBtns.nth(0).click();

  await expect(page.getByText('3 Selected')).toBeVisible();
  await expect(page.getByRole('table').first()).toBeVisible();
  await expect(page.getByText(/AI Property Recommendation/i)).toBeVisible();

  await page.getByRole('button', { name: /Compare Routes/i }).click();
  await expect(page.getByText(/Estimated driving distances/i)).toBeVisible();

  // 8. Switch to Villas and compare 3+ villas separately
  await page.getByRole('button', { name: /^Villas/ }).click();
  await expect(page.getByText('No properties selected for comparison.')).toBeVisible();
  await page.getByRole('button', { name: 'Explore Villas' }).click();
  const villaAddBtns = page.getByRole('button', { name: 'Add to Compare' });
  await villaAddBtns.nth(0).click();
  await villaAddBtns.nth(0).click();
  await villaAddBtns.nth(0).click();
  await expect(page.getByText('3 Selected')).toBeVisible();
  await expect(page.getByRole('table').first()).toContainText('Villa Parameter');

  // 9. Verify mobile responsiveness without horizontal overflow on /compare and /create-project
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.goto('/create-project');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
