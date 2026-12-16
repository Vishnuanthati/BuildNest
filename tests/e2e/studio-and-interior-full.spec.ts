import { expect, test } from '@playwright/test';

test.describe('Property Cards, Enhanced Building Studio, Budget/Timeline & Dedicated Interior Studio', () => {
  test('Property card segregation on Buy Plots/Villas & Open in Building Studio pre-population', async ({ page }) => {
    await page.goto('/plots');
    await expect(page.getByRole('button', { name: 'Plot 24 · The Grove', exact: true })).toBeVisible();
    // 5-section structured metrics on Plot cards (sq yd & Open in Building Studio)
    await expect(page.getByText(/sq yd/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open in Building Studio' }).first()).toBeVisible();

    // Add a plot to Compare from /plots
    const cmpBtn = page.getByRole('button', { name: 'Add to Compare' }).first();
    await cmpBtn.click();
    await expect(page.getByRole('button', { name: 'Added to Compare' }).first()).toBeVisible();

    // Open Plot directly in Building Studio
    await page.getByRole('button', { name: 'Open in Building Studio' }).first().click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByText(/Linked Marketplace Plot/i)).toBeVisible();
  });

  test('13-accordion Studio requirements, 2D plan, dynamic Budget, 11-stage Timeline & Dedicated Interior Studio', async ({ page }) => {
    await page.goto('/studio');

    // Verify 13 accordion requirement sections exist in sidebar
    await expect(page.getByRole('button', { name: /^1\. Plot & Location Details/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^2\. Building Type/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^8\. Outdoor Facilities/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^13\. Advanced Requirements/ })).toBeVisible();

    // Expand Outdoor Facilities & verify Swimming Pool conditional configuration fields
    await page.getByRole('button', { name: /^8\. Outdoor Facilities/ }).click();
    await page.getByLabel('Swimming pool').check();
    await expect(page.getByText('Swimming Pool Configuration')).toBeVisible();

    // Verify Generate Building button feedback
    await page.getByRole('button', { name: 'Generate Building' }).click();
    await expect(page.getByRole('status').filter({ hasText: /Generated/i })).toBeVisible();

    // Switch to Interactive 2D Plan & verify floor switcher
    await page.getByRole('button', { name: '2D Plan', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Ground Floor', exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: /Dimensioned plot/ })).toBeVisible();

    // Check Construction Estimates tab (11 categories + materials + labour)
    await page.getByRole('button', { name: 'Construction Estimates', exact: true }).click();
    await expect(page.getByText(/Indicative Construction Estimate/i).first()).toBeVisible();
    await expect(page.getByText(/Foundation and RCC Structure/i)).toBeVisible();
    await expect(page.getByText(/Material Quantities & Cost/i)).toBeVisible();
    await expect(page.getByText(/Workforce & Labour Allocation/i)).toBeVisible();

    // Check 11-Stage Construction Timeline tab
    await page.getByRole('button', { name: 'Construction timeline', exact: true }).click();
    await expect(page.getByText(/11-Stage Execution Roadmap/i)).toBeVisible();
    await expect(page.getByText('Site Survey and Planning')).toBeVisible();
    await expect(page.getByText('Final Inspection and Handover')).toBeVisible();
    await expect(page.getByText(/Cumulative 100%/)).toBeVisible();

    // Open Dedicated Separate Interior Design Studio Page (/interior)
    await page.getByRole('button', { name: 'Interiors', exact: true }).click();
    await expect(page).toHaveURL(/\/interior$/);
    const interiorPage = page.locator('section.interior');
    await expect(interiorPage).toBeVisible();

    // Test targeted Sofa color, theme switch & Save Interior Design sync
    await interiorPage.getByLabel('Interior theme style').selectOption('Luxury');
    await interiorPage.getByLabel('Target color object').selectOption('sofaColor');
    await interiorPage.getByRole('button', { name: 'Apply color #0E8C84' }).click();
    await expect(interiorPage.getByText(/Interior Cost Estimate/i)).toBeVisible();

    await interiorPage.getByRole('button', { name: 'Save Interior Design' }).click();
    await interiorPage.getByRole('button', { name: 'Your design', exact: true }).click();
    await expect(page).toHaveURL(/\/studio$/);

    // Verify synced interior status on Construction Estimates tab
    await page.getByRole('button', { name: 'Construction Estimates', exact: true }).click();
    await expect(page.getByText(/Edit Saved Interior Budget/i)).toBeVisible();
  });
});
