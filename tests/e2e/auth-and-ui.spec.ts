import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startTestSmtpServer } from '../helpers/smtp-test-server';

const DATA_ROOT = path.join(process.cwd(), '.data');
const E2E_SMTP_PORT = Number(process.env.SMTP_PORT ?? 2599);

function hashScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

test.describe('Authentication, Real-Time Email Password Reset & UI Polish E2E', () => {
  let smtpServer: Awaited<ReturnType<typeof startTestSmtpServer>>;
  const createdEmails: string[] = [];

  test.beforeAll(async () => {
    smtpServer = await startTestSmtpServer(E2E_SMTP_PORT);
  });

  test.afterAll(async () => {
    await smtpServer.close();

    // Clean up test records so workspace data stays clean
    const usersFile = path.join(DATA_ROOT, 'users.json');
    if (fs.existsSync(usersFile)) {
      const users = JSON.parse(fs.readFileSync(usersFile, 'utf8')) as Array<{ email: string }>;
      fs.writeFileSync(
        usersFile,
        JSON.stringify(users.filter((u) => !createdEmails.includes(u.email.toLowerCase())), null, 2)
      );
    }

    const sellersFile = path.join(DATA_ROOT, 'seller-registrations.json');
    if (fs.existsSync(sellersFile)) {
      const sellers = JSON.parse(fs.readFileSync(sellersFile, 'utf8')) as Array<{ email: string }>;
      fs.writeFileSync(
        sellersFile,
        JSON.stringify(sellers.filter((s) => !createdEmails.includes(s.email.toLowerCase())), null, 2)
      );
    }

    const resetsFile = path.join(DATA_ROOT, 'password-resets.json');
    if (fs.existsSync(resetsFile)) {
      const resets = JSON.parse(fs.readFileSync(resetsFile, 'utf8')) as Array<{ email: string }>;
      fs.writeFileSync(
        resetsFile,
        JSON.stringify(
          resets.filter(
            (r) =>
              !createdEmails.includes(r.email.toLowerCase()) &&
              r.email.toLowerCase() !== 'admin@realhouz.in'
          ),
          null,
          2
        )
      );
    }

    for (const f of ['reset-rate-limits.json', 'admin-auth.json', 'session-revocations.json']) {
      const target = path.join(DATA_ROOT, f);
      if (fs.existsSync(target)) fs.rmSync(target, { force: true });
    }
  });

  test('renders tagline below RealHouz logo cleanly without inflating navbar height', async ({
    page,
  }) => {
    await page.goto('/');

    const header = page.locator('header').first();
    const tagline = header.getByText('From finding land to building dreams', { exact: true });
    await expect(tagline).toBeVisible();

    const headerHeight = await header.evaluate((el) => el.getBoundingClientRect().height);
    expect(headerHeight).toBeLessThanOrEqual(84);
  });

  test('completes real SMTP email password reset flow for User without UI link leaks, plus countdown, strength bar, and Buyer label removal', async ({
    page,
  }) => {
    const email = `e2e-user-${Date.now()}@example.com`;
    createdEmails.push(email);
    const initialPass = 'BuildVista@2026';
    const updatedPass = 'NewVista@2026!';

    await page.goto('/');
    await page.getByRole('button', { name: 'Sign In' }).click();
    const dialog = page.getByRole('dialog', { name: 'Sign in' });
    await expect(dialog).toBeVisible();

    await expect(dialog.getByText(/Set new password|Set up password/i)).toHaveCount(0);

    // Register a new user cleanly
    await dialog.getByRole('button', { name: 'Create an account' }).click();
    await dialog.getByLabel('Your name').fill('Srinivas Reddy');
    await dialog.getByLabel('Email address').fill(`  ${email} `);
    await dialog.getByLabel('Password', { exact: true }).fill(initialPass);
    await dialog.getByRole('button', { name: /Create account/i }).click();

    await expect(dialog).toHaveCount(0);
    const header = page.locator('header').first();
    await expect(header.getByText('Srinivas Reddy', { exact: true })).toBeVisible();
    await expect(header.getByText('buyer', { exact: false })).toHaveCount(0);

    // Sign out, verify invalid login rejected, then trigger Forgot Password
    await header.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel('Password', { exact: true }).fill('WrongPass@999');
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(dialog.getByRole('alert')).toContainText('Invalid email address or password');

    await dialog.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(dialog.getByRole('tab', { name: 'User' })).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Seller' })).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Admin' })).toBeVisible();

    const msgBefore = smtpServer.messages.length;
    await dialog.getByLabel('Email address').fill(`  ${email.toUpperCase()}  `);
    await dialog.getByRole('button', { name: /Send recovery email/i }).click();

    // Must show exact non-enumerating success message and NO reset links or outbox messages
    await expect(dialog.getByRole('status')).toContainText(
      'If an account exists with this email address, you will receive a password reset link shortly. Please check your inbox or spam folder.'
    );
    await expect(dialog.getByText(/Open Reset Password Page/i)).toHaveCount(0);
    await expect(dialog.getByText(/outbox/i)).toHaveCount(0);

    // 60-second countdown disabled Resend button + Change email address + Back to sign in visible
    const resendBtn = dialog.getByRole('button', { name: /Resend email/i });
    await expect(resendBtn).toBeDisabled();
    await expect(resendBtn).toContainText(/\(\d+s\)/);
    await expect(dialog.getByRole('button', { name: 'Change email address' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Back to sign in' })).toBeVisible();

    // Verify Change email address button restores editable email form
    await dialog.getByRole('button', { name: 'Change email address' }).click();
    await expect(dialog.getByLabel('Email address')).toBeVisible();

    // Wait for real SMTP email captured on E2E SMTP listener
    expect(smtpServer.messages.length).toBeGreaterThan(msgBefore);
    const resetMail = smtpServer.messages.find((m) => m.rcptTo.some((r) => r.includes(email)));
    expect(resetMail?.subject).toBe('Reset Your Password');
    expect(resetMail?.html).toContain('Reset My Password');
    expect(resetMail?.html).toContain('15 minutes');
    expect(resetMail?.resetUrl).toContain('/reset-password?token=');

    const resetHref = new URL(resetMail!.resetUrl!).pathname + new URL(resetMail!.resetUrl!).search;

    // Visit /reset-password and test strength indicator + Update Password
    await page.goto(resetHref);
    await expect(page.getByText('From finding land to building dreams', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reset Password' })).toBeVisible();
    await expect(page.getByLabel('New Password', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Confirm Password', { exact: true })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Password strength' })).toBeVisible();

    await page.getByLabel('New Password', { exact: true }).fill('weak');
    await expect(page.getByText('Weak', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Show new password' }).click();
    await expect(page.getByLabel('New Password', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide new password' }).click();

    await page.getByLabel('New Password', { exact: true }).fill(updatedPass);
    await expect(page.getByText('Strong', { exact: true })).toBeVisible();
    await page.getByLabel('Confirm Password', { exact: true }).fill(updatedPass);
    await page.getByRole('button', { name: 'Update Password' }).click();

    await expect(
      page.getByText(
        'Your password has been reset successfully. You can now sign in using your new password.'
      )
    ).toBeVisible();

    // Redirects back to Home Page with Sign In modal open automatically
    await expect(page).toHaveURL(/\/$/, { timeout: 6000 });
    await expect(dialog).toBeVisible();

    // Old password rejected, updated password succeeds
    await dialog.getByLabel('Email address').fill(email);
    await dialog.getByLabel('Password', { exact: true }).fill(initialPass);
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(dialog.getByRole('alert')).toContainText('Invalid email address or password');

    await dialog.getByLabel('Password', { exact: true }).fill(updatedPass);
    await dialog.getByRole('button', { name: /^Sign in$/i }).click();
    await expect(header.getByText('Srinivas Reddy', { exact: true })).toBeVisible();
  });

  test('completes Forgot Password -> Real SMTP Email -> Reset Password -> Login for Seller and Admin roles', async ({
    page,
  }) => {
    const sellerEmail = `e2e-seller-${Date.now()}@example.com`;
    createdEmails.push(sellerEmail);
    const sellersFile = path.join(DATA_ROOT, 'seller-registrations.json');
    fs.mkdirSync(DATA_ROOT, { recursive: true });
    const existing = fs.existsSync(sellersFile)
      ? JSON.parse(fs.readFileSync(sellersFile, 'utf8'))
      : [];
    const makeDoc = (k: string) => ({
      key: k,
      label: k,
      originalName: 'doc.pdf',
      storedFilename: 'doc.pdf',
      mimeType: 'application/pdf',
      size: 120,
    });
    existing.push({
      id: `seller-e2e-${Date.now()}`,
      name: 'Raghav Seller',
      phone: '9999988881',
      email: sellerEmail,
      passwordHash: hashScrypt('OldSeller@2026'),
      location: 'Kokapet',
      documents: {
        aadhaar: makeDoc('aadhaar'),
        pan: makeDoc('pan'),
        buildingPermit: makeDoc('buildingPermit'),
        encumbrance: makeDoc('encumbrance'),
      },
      status: 'Accepted',
      createdAt: new Date().toISOString(),
    });
    fs.writeFileSync(sellersFile, JSON.stringify(existing, null, 2));

    // Seller recovery via UI
    await page.goto('/');
    await page.getByRole('button', { name: 'Sign In' }).click();
    const dialog = page.getByRole('dialog', { name: 'Sign in' });
    await dialog.getByRole('tab', { name: 'Seller' }).click();
    await dialog.getByRole('button', { name: 'Forgot password?' }).click();
    await dialog.getByLabel('Email address').fill(sellerEmail);
    await dialog.getByRole('button', { name: /Send recovery email/i }).click();
    await expect(dialog.getByRole('status')).toContainText(
      'If an account exists with this email address'
    );

    const sellerMail = smtpServer.messages.find((m) => m.rcptTo.some((r) => r.includes(sellerEmail)));
    expect(sellerMail?.resetUrl).toContain('/reset-password?token=');
    await page.goto(new URL(sellerMail!.resetUrl!).pathname + new URL(sellerMail!.resetUrl!).search);
    await expect(page.getByText('Seller Account')).toBeVisible();
    await page.getByLabel('New Password', { exact: true }).fill('NewSeller@2027!');
    await page.getByLabel('Confirm Password', { exact: true }).fill('NewSeller@2027!');
    await page.getByRole('button', { name: 'Update Password' }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 6000 });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Email address').fill(sellerEmail);
    await dialog.getByLabel('Password', { exact: true }).fill('NewSeller@2027!');
    await dialog.getByRole('button', { name: /Sign In as Seller/i }).click();
    await expect(page).toHaveURL(/\/sell$/);

    // Admin recovery via UI
    await page.goto('/');
    const header = page.locator('header').first();
    await header.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await dialog.getByRole('tab', { name: 'Admin' }).click();
    await dialog.getByRole('button', { name: 'Forgot password?' }).click();
    await dialog.getByLabel('Email address').fill('admin@realhouz.in');
    await dialog.getByRole('button', { name: /Send recovery email/i }).click();
    await expect(dialog.getByRole('status')).toContainText(
      'If an account exists with this email address'
    );

    const adminMail = smtpServer.messages.find((m) =>
      m.rcptTo.some((r) => r.includes('admin@realhouz.in'))
    );
    expect(adminMail?.resetUrl).toContain('/reset-password?token=');
    await page.goto(new URL(adminMail!.resetUrl!).pathname + new URL(adminMail!.resetUrl!).search);
    await expect(page.getByText('Administrator Account')).toBeVisible();
    await page.getByLabel('New Password', { exact: true }).fill('AdminUpdated@2027!');
    await page.getByLabel('Confirm Password', { exact: true }).fill('AdminUpdated@2027!');
    await page.getByRole('button', { name: 'Update Password' }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 6000 });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Email address').fill('admin@realhouz.in');
    await dialog.getByLabel('Password', { exact: true }).fill('AdminUpdated@2027!');
    await dialog.getByRole('button', { name: /Sign In as Admin/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('blocks unauthorized /reset-password access and renders invalid token and Google OAuth errors cleanly', async ({
    page,
  }) => {
    // Missing token blocked
    await page.goto('/reset-password');
    await expect(page.getByText('Reset Link Unavailable')).toBeVisible();
    await expect(page.getByLabel('New Password', { exact: true })).toHaveCount(0);

    // Invalid token blocked
    await page.goto('/reset-password?token=invalid-expired-token');
    await expect(page.getByText('Reset Link Unavailable')).toBeVisible();
    await expect(page.getByText('Request a New Reset Link')).toBeVisible();
    await expect(page.getByText(/Open newly generated reset link/i)).toHaveCount(0);

    // Google OAuth error still displayed cleanly
    await page.goto('/?auth_error=Google%20account%20cancelled');
    await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Sign in' }).getByRole('alert')).toContainText(
      'Google account cancelled'
    );
  });
});
