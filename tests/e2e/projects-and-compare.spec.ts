import { test, expect } from '@playwright/test';

test('Two-level Projects navigation, Building Studio save to My Projects CRUD, Create Your Project studio, and Compare Properties workflow', async ({ page }) => {
  await page.goto('/');

  // 1. Verify Main Navbar contains only top-level links and NO secondary items
  const navText = await page.locator('header nav').innerText();
  expect(navText.indexOf('Compare')).toBeGreaterThan(-1);
  expect(navText.indexOf('Projects')).toBeGreaterThan(navText.indexOf('Compare'));
  expect(navText).not.toContain('Buy Plots');
  expect(navText).not.toContain('Buy Villas');
  expect(navText).not.toContain('My Projects');
  expect(navText).not.toContain('Create My Own Project');
  expect(navText).not.toContain('Create Your Project');

  // 2. Sign in via demo buyer so Home route links proceed
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByRole('button', { name: /Continue as demo buyer/ }).click();

  // 3. Click Projects directly to open Projects parent page with horizontal secondary tabs
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  const myProjectsTab = page.getByRole('tab', { name: 'My Projects', exact: true });
  const createOwnTab = page.getByRole('tab', { name: 'Create My Own Project', exact: true });
  await expect(myProjectsTab).toBeVisible();
  await expect(createOwnTab).toBeVisible();
  await expect(myProjectsTab).toHaveAttribute('aria-selected', 'true');

  // Verify horizontal side-by-side placement
  const myBox = await myProjectsTab.boundingBox();
  const createBox = await createOwnTab.boundingBox();
  expect(Math.abs((myBox?.y ?? 0) - (createBox?.y ?? 0))).toBeLessThanOrEqual(4);
  expect((createBox?.x ?? 0)).toBeGreaterThan((myBox?.x ?? 0));

  // 3b. Switch to Create My Own Project secondary tab and open existing Create Your Project studio
  await createOwnTab.click();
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
  const compareStateRes = page.waitForResponse((r) => r.url().includes('/api/compare/state'));
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(page.getByRole('heading', { name: 'Compare Properties' })).toBeVisible();
  await compareStateRes.catch(() => {});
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

test('Building Studio Save to Projects persists to My Projects with View, Edit, Continue, and Delete', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByRole('button', { name: /Continue as demo buyer/ }).click();

  await page.getByRole('link', { name: 'Building Studio', exact: true }).click();
  await expect(page).toHaveURL(/\/studio$/);
  await page.getByRole('button', { name: 'Save to Projects' }).click();
  await expect(page.getByRole('status').filter({ hasText: /saved to My Projects/i })).toBeVisible();

  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByText('Building Type', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Plot Size', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Est. Budget', { exact: true }).first()).toBeVisible();

  // Persist across browser refresh
  await page.reload();
  await expect(page.getByRole('button', { name: 'View', exact: true }).first()).toBeVisible();

  // Edit
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  const editDialog = page.getByRole('dialog', { name: 'Edit saved project' });
  await expect(editDialog).toBeVisible();
  await editDialog.getByLabel('Project Name').fill('Custom Jubilee Villa');
  await editDialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('heading', { name: 'Custom Jubilee Villa' })).toBeVisible();

  // View
  await page.getByRole('button', { name: 'View', exact: true }).first().click();
  const viewDialog = page.getByRole('dialog', { name: /Project preview/i });
  await expect(viewDialog).toBeVisible();
  await viewDialog.getByRole('button', { name: 'Close modal' }).click();

  // Continue in Building Studio
  await page.getByRole('button', { name: 'Continue', exact: true }).first().click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByRole('heading', { name: /Building Studio/i })).toBeVisible();

  // Delete
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.getByRole('button', { name: 'Delete', exact: true }).first().click();
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Custom Jubilee Villa' })).toHaveCount(0);
});
