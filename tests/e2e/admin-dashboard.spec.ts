import { expect, test } from '@playwright/test';

test.describe('RealHouz Enterprise Admin Dashboard E2E', () => {
  test('blocks unauthorized /admin access, authenticates via /admin/signin, navigates core sections, and verifies mobile responsiveness', async ({
    page,
  }) => {
    // 1. Unauthenticated /admin redirects to /admin/signin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/signin/);
    await expect(page.getByRole('heading', { name: 'Admin Sign In' })).toBeVisible();
    await expect(page.getByText('From finding land to building dreams').first()).toBeVisible();

    // 2. Test Show/Hide password & Remember Me on rectangular Admin Sign In window
    await page.getByLabel('Email or Username').fill('admin@realhouz.in');
    const pwInput = page.getByLabel('Password', { exact: true });
    await pwInput.fill('BuildVista@Admin2026');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pwInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await page.getByLabel('Remember Me').check();

    // 3. Sign in -> Redirects to /admin Executive Overview
    await page.getByRole('button', { name: /^Sign In$/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Platform Executive Overview' })).toBeVisible();
    await expect(page.getByText('Total Registered Users')).toBeVisible();
    await expect(page.getByText('Pending Seller Requests')).toBeVisible();

    // 4. Navigate across sidebar sections & global search
    const sidebar = page.getByRole('navigation', { name: 'Admin sidebar navigation' });
    await sidebar.getByRole('button', { name: 'User Management' }).click();
    await expect(page.getByRole('heading', { name: /User & Buyer Management/i })).toBeVisible();

    await sidebar.getByRole('button', { name: 'Seller Approval Requests' }).click();
    await expect(page.getByRole('heading', { name: 'Seller Approval Requests' })).toBeVisible();

    await sidebar.getByRole('button', { name: 'Property Management' }).click();
    await expect(page.getByRole('heading', { name: /Property Management/i })).toBeVisible();

    await sidebar.getByRole('button', { name: 'Construction Management' }).click();
    await expect(page.getByRole('heading', { name: /Construction Management/i })).toBeVisible();

    await sidebar.getByRole('button', { name: 'Material Management' }).click();
    await expect(page.getByRole('heading', { name: /Construction Material Management/i })).toBeVisible();

    await sidebar.getByRole('button', { name: 'AI Management' }).click();
    await expect(page.getByRole('heading', { name: /AI Management & Monitoring/i })).toBeVisible();

    await sidebar.getByRole('button', { name: 'Reports and Analytics' }).click();
    await expect(page.getByRole('heading', { name: /Reports & Operational Intelligence/i })).toBeVisible();

    await sidebar.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: /Platform Settings & Administrative Control/i })).toBeVisible();

    // 5. Mobile viewport responsiveness check (no horizontal overflow + mobile drawer opens)
    await page.setViewportSize({ width: 390, height: 844 });
    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2
    );
    expect(noOverflow).toBeTruthy();

    await page.getByRole('button', { name: 'Open admin menu' }).click();
    await expect(page.getByRole('button', { name: 'Close navigation drawer' })).toBeVisible();
    await page.getByRole('button', { name: 'Close navigation drawer' }).click();

    // 6. Secure Logout redirects back to /admin/signin
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('aside').getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/admin\/signin/);
  });
});
