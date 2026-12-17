import { expect, test } from '@playwright/test';

test.describe('Discover Page Filter & Match Enhancement E2E', () => {
  test('Test Cases 1-10, dynamic filtering, chips, verification, and image rendering', async ({ page }) => {
    await page.goto('/discover');

    // Verify 7-accordion layout defaults: Basic Filters expanded, remaining 6 collapsed
    await expect(page.getByRole('button', { name: /Basic Filters/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    for (const label of [
      /Property Specifications/i,
      /Location & Connectivity/i,
      /Amenities & Facilities/i,
      /Legal & Verification/i,
      /Environmental Factors/i,
      /AI Smart Filters/i,
    ]) {
      await expect(page.getByRole('button', { name: label })).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    }

    // Verify expanded sample dataset (>= 65 listings)
    const countTag = page.locator('.tag', { hasText: /matching properties/i }).first();
    await expect(countTag).toBeVisible();
    const initialCount = Number(((await countTag.innerText()).match(/\d+/)?.[0]) ?? 0);
    expect(initialCount).toBeGreaterThanOrEqual(65);

    // Check visible above-the-fold Discover property images loaded cleanly (naturalWidth > 0)
    await page.locator('.property-card .property-image img').first().waitFor({ state: 'visible' });
    const imgsLoaded = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('.property-card .property-image img'));
      return imgs.length > 10 && imgs.slice(0, 4).every((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0);
    });
    expect(imgsLoaded).toBe(true);

    // Test Case 1: Plot Budget Filter (₹20L - ₹50L)
    await page.getByLabel('Property type').selectOption('plot');
    await page.getByLabel('Minimum price (₹)').fill('2000000');
    await page.getByLabel('Maximum price or monthly rent (₹)').fill('5000000');
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.getByLabel('Active filters')).toContainText('Min Budget: ₹20 L');
    await expect(page.getByLabel('Active filters')).toContainText('Max Budget: ₹50 L');

    // Test Case 2: Plot Specifications (East + HMDA + 40 ft road + Corner = Yes)
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByLabel('Property type').selectOption('plot');
    await page.getByRole('button', { name: /Property Specifications/i }).click();
    await page.getByRole('region', { name: /Property Specifications/i }).getByText('East', { exact: true }).click();
    await page.getByLabel('Road width').selectOption('40');
    await page.getByLabel('Corner plot').selectOption('Yes');
    await page.getByRole('button', { name: /Legal & Verification/i }).click();
    await page.getByRole('region', { name: /Legal & Verification/i }).getByText('HMDA', { exact: true }).click();
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.getByLabel('Active filters')).toContainText('Road ≥ 40 ft');
    await expect(page.getByLabel('Active filters')).toContainText('Corner Plot: Yes');
    await expect(page.getByLabel('Active filters')).toContainText('Approval: HMDA');
    await expect(page.getByText('Kokapet Neopolis Ridge · Plot 101')).toBeVisible();

    // Test Case 7: Dynamic Property-Type Switching (Plot -> Villa hides plot fields and clears them)
    await page.getByLabel('Property type').selectOption('villa');
    await expect(page.getByRole('combobox', { name: 'Plot dimensions', exact: true })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Corner plot', exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Remove filter Corner Plot: Yes')).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Number of Floors', exact: true })).toBeVisible();

    // Test Case 3: Villa Specifications (4+ BHK, 4+ bath, 3+ floors, Garden, Pool, 2+ cars, Fully furnished)
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByLabel('Property type').selectOption('villa');
    await page.getByLabel('Minimum bedrooms').selectOption('4');
    await page.getByLabel('Number of Bathrooms').selectOption('4');
    await page.getByLabel('Number of Floors').selectOption('3');
    await page.getByLabel('Parking Capacity').selectOption('2');
    await page.getByRole('region', { name: /Property Specifications/i }).getByText('Fully furnished', { exact: true }).click();
    await page.getByRole('button', { name: /Amenities & Facilities/i }).click();
    await page.getByLabel('Private garden').selectOption('Yes');
    await page.getByLabel('Private swimming pool').selectOption('Yes');
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.getByText('Kokapet Pavilion Sky Villa · V01')).toBeVisible();

    // Test Case 4: Location + Budget + Construction Status (Kokapet + Villa + <= 2 Cr + Ready to move)
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByLabel('Locality, district or project').fill('Kokapet');
    await page.getByLabel('Property type').selectOption('villa');
    await page.getByLabel('Maximum price or monthly rent (₹)').fill('20000000');
    await page.getByRole('region', { name: /Property Specifications/i }).getByText('Ready to move', { exact: true }).click();
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.locator('.property-card')).toHaveCount(2);

    // Test Case 5: Legal & Verification (Verified seller + Permit Verified + Encumbrance Verified)
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByLabel('Verified seller').selectOption('Yes');
    const legalRegion = page.getByRole('region', { name: /Legal & Verification/i });
    const permitGroup = legalRegion.locator('fieldset', { hasText: 'Building Permit Status' });
    const encGroup = legalRegion.locator('fieldset', { hasText: 'Encumbrance Document Status' });
    await permitGroup.getByText('Verified', { exact: true }).click();
    await encGroup.getByText('Verified', { exact: true }).click();
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.locator('.property-card').first()).toContainText('Verified Seller');

    // Test Case 6: AI Smart Filter (Plot + Flood Risk Low + Future Expansion Yes + Feasibility Suitable)
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await page.getByLabel('Property type').selectOption('plot');
    await page.getByRole('button', { name: /Environmental Factors/i }).click();
    await page
      .getByRole('region', { name: /Environmental Factors/i })
      .locator('fieldset', { hasText: 'Flood Risk Level' })
      .getByText('Low', { exact: true })
      .click();
    await page.getByRole('button', { name: /AI Smart Filters/i }).click();
    await page.getByLabel('Future expansion possibility').selectOption('Yes');
    await page
      .getByRole('region', { name: /AI Smart Filters/i })
      .locator('fieldset', { hasText: 'Construction Feasibility' })
      .getByText('Suitable', { exact: true })
      .click();
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.getByLabel('Active filters')).toContainText('Feasibility: Suitable');

    // Test Case 8: No Matching Properties empty state + Clear Filters recovery
    await page.getByLabel('Locality, district or project').fill('Kokapet');
    await page.getByLabel('Maximum price or monthly rent (₹)').fill('100000');
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(
      page.getByText('No properties match your selected filters. Try adjusting your preferences.')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Clear Filters', exact: true }).click();
    await expect(countTag).toContainText(String(initialCount));

    // Removable chip + Save & Restore Search (Test Case 9 & 10)
    await page.getByLabel('Locality, district or project').fill('Tellapur');
    await page.getByLabel('Property type').selectOption('plot');
    await page.getByRole('button', { name: /Apply Filters/i }).click();
    await expect(page.getByLabel('Remove filter Search: Tellapur')).toBeVisible();
    await page.getByRole('button', { name: 'Save search on device' }).click();

    await page.reload();
    await page.getByRole('button', { name: 'Load saved search' }).click();
    await expect(page.getByLabel('Locality, district or project')).toHaveValue('Tellapur');
    await expect(page.getByLabel('Property type')).toHaveValue('plot');

    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(countTag).toContainText(String(initialCount));

    // 360° Virtual Tour modal opens and closes cleanly
    await page.getByRole('button', { name: '360° Virtual Tour' }).first().click();
    await expect(page.getByRole('dialog')).toContainText('360° VIRTUAL TOUR PREVIEW');
    await page.getByRole('button', { name: 'Close virtual tour' }).click();

    // Regression check: selecting pill checkboxes across sections must not scroll/blank the sidebar container
    const sidebarAside = page.locator('aside[aria-label="Property discovery filters"]');
    await sidebarAside.getByLabel('Property type').selectOption('plot');
    await sidebarAside.getByRole('button', { name: /Property Specifications/i }).click();
    await sidebarAside.locator('label', { hasText: /^East$/ }).click();
    await sidebarAside.getByRole('button', { name: /Legal & Verification/i }).click();
    await sidebarAside.locator('label', { hasText: /^HMDA$/ }).click();
    const asideScrollTop = await sidebarAside.evaluate((el) => el.scrollTop);
    expect(asideScrollTop).toBe(0);
    await expect(sidebarAside.getByRole('heading', { name: 'Filter & Match' })).toBeVisible();
    await expect(sidebarAside.getByRole('button', { name: /Apply Filters/i })).toBeVisible();
  });
});
