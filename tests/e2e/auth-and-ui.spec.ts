import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

test.describe('Authentication, Reset Password & UI Polish E2E', () => {
  test('renders tagline below BuildVista logo cleanly without inflating navbar height', async ({
    page,
  }) => {
    await page.goto('/');

    const header = page.locator('header').first();
    const tagline = header.getByText('Visualize, plan and construct.', { exact: true });
    await expect(tagline).toBeVisible();

    const headerHeight = await header.evaluate((el) => el.getBoundingClientRect().height);
    expect(headerHeight).toBeLessThanOrEqual(84);
  });

  test('removes Set new password option and removes Buyer label beside username after login', async ({
    page,
  }) => {
    const email = `e2e-user-${Date.now()}@example.com`;
    const initialPass = 'BuildVista@2026';
    const updatedPass = 'NewVista@2026';

    await page.goto('/');
    await page.getByRole('button', { name: 'Sign In' }).click();
    const dialog = page.getByRole('dialog', { name: 'Sign in' });
    await expect(dialog).toBeVisible();

    // Set up / Set new password option must not exist anywhere in Sign In modal
    await expect(dialog.getByText(/Set new password|Set up password/i)).toHaveCount(0);

    // Register a new user cleanly
    await dialog.getByRole('button', { name: 'Create an account' }).click();
    await dialog.getByLabel('Your name').fill('Srinivas Reddy');
    await dialog.getByLabel('Email address').fill(`  ${email} `);
    await dialog.getByLabel('Password', { exact: true }).fill(initialPass);
    await dialog.getByRole('button', { name: /Create account/i }).click();

    // Wait for modal close and user navbar badge to appear WITHOUT "Buyer" label
    await expect(dialog).toHaveCount(0);
    const header = page.locator('header').first();
    await expect(header.getByText('Srinivas Reddy', { exact: true })).toBeVisible();
    await expect(header.getByText('buyer', { exact: false })).toHaveCount(0);

    // Sign out cleanly, test wrong credentials error, then valid credentials login
    await header.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel('Password', { exact: true }).fill('WrongPass@999');
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(dialog.getByRole('alert')).toContainText('Invalid email address or password');

    await dialog.getByLabel('Password', { exact: true }).fill(initialPass);
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(header.getByText('Srinivas Reddy', { exact: true })).toBeVisible();

    // Sign out and run complete Forgot Password -> Reset Password -> Home Redirect -> Login flow
    await header.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await dialog.getByRole('button', { name: 'Forgot password?' }).click();
    await dialog.getByLabel('Email address').fill(`  ${email.toUpperCase()}  `);
    await dialog.getByRole('button', { name: /Send recovery email/i }).click();

    await expect(dialog.getByRole('status')).toContainText(
      /Password reset email|reset link has been sent/i
    );

    // Retrieve the delivered reset link from the local mail outbox cleanly
    const outboxPath = path.join(process.cwd(), '.data', 'email-outbox.json');
    const outbox = JSON.parse(fs.readFileSync(outboxPath, 'utf8')) as Array<{
      to: string;
      subject: string;
      resetUrl?: string;
    }>;
    const resetMail = outbox.find((entry) => entry.to === email);
    expect(resetMail?.subject).toBe('Reset Your Password – BuildVista');
    expect(resetMail?.resetUrl).toContain('/reset-password?token=');
    const resetHref = new URL(resetMail!.resetUrl!).pathname + new URL(resetMail!.resetUrl!).search;

    // Reset Password page is accessible without sign in and contains required elements
    await page.goto(resetHref);
    await expect(page.getByText('Visualize, plan and construct.', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reset Password' })).toBeVisible();
    await expect(page.getByLabel('New Password', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Confirm Password', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Show new password' }).click();
    await expect(page.getByLabel('New Password', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide new password' }).click();

    await page.getByLabel('New Password', { exact: true }).fill(updatedPass);
    await page.getByLabel('Confirm Password', { exact: true }).fill(updatedPass);
    await page.getByRole('button', { name: 'Reset Password' }).click();

    await expect(
      page.getByText(
        'Your password has been reset successfully. You can now sign in using your new password.'
      )
    ).toBeVisible();

    // Automatically redirects back to Home Page
    await expect(page).toHaveURL(/\/$/, { timeout: 6000 });

    // Old password rejected, updated password accepted
    await page.getByRole('button', { name: 'Sign In' }).click();
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel('Password', { exact: true }).fill(initialPass);
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(dialog.getByRole('alert')).toContainText('Invalid email address or password');

    await dialog.getByLabel('Password', { exact: true }).fill(updatedPass);
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(header.getByText('Srinivas Reddy', { exact: true })).toBeVisible();

    // Clean up local session & verify Discover page removed translation toggle cleanly
    await header.getByRole('link', { name: 'Discover' }).click();
    await expect(page).toHaveURL(/\/discover$/);
    await expect(page.getByRole('button', { name: /తెలుగు|English/i })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Property discovery' })).toBeVisible();
  });

  test('renders expired/invalid reset token error and Google OAuth error cleanly on UI', async ({
    page,
  }) => {
    await page.goto('/reset-password?token=invalid-expired-token');
    await expect(page.getByText('Reset Link Unavailable')).toBeVisible();
    await expect(page.getByText('Request a New Reset Link')).toBeVisible();

    await page.goto('/?auth_error=Google%20account%20cancelled');
    await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Sign in' }).getByRole('alert')).toContainText(
      'Google account cancelled'
    );
  });
});
