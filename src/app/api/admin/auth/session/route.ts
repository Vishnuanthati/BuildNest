import { NextResponse } from 'next/server';
import {
  bumpSessionVersion,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
  validatePasswordStrength,
} from '@/lib/auth-server';
import {
  appendAdminActivityLog,
  changeAdminAccountPassword,
  configureAdminTwoFactor,
  getAuthenticatedAdmin,
  getPlatformSettings,
  listAdminLoginHistory,
  listAdminSellers,
  listAllAdminProperties,
  listPlatformNotifications,
  listSupportTickets,
  recordAdminLoginHistory,
} from '@/lib/admin-store';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false, admin: null }, { status: 401 });
  }

  const settings = getPlatformSettings();
  const sellers = listAdminSellers();
  const properties = listAllAdminProperties();
  const tickets = listSupportTickets();
  const notifications = listPlatformNotifications();

  const pendingSellers = sellers.filter(
    (s) => s.approvalStatus === 'Pending' || s.approvalStatus === 'Under Review'
  ).length;
  const pendingProperties = properties.filter((p) => p.publicationStatus === 'Pending Review').length;
  const openTickets = tickets.filter((t) => t.status === 'Open' || t.status === 'Reopened').length;

  return NextResponse.json({
    authenticated: true,
    admin,
    inactivityTimeoutMinutes: settings.security.sessionInactivityTimeoutMinutes,
    badges: {
      pendingSellers,
      pendingProperties,
      totalPendingApprovals: pendingSellers + pendingProperties,
      openTickets,
      unreadNotifications: notifications.reduce((acc, n) => acc + (n.unreadCount > 0 ? 1 : 0), 0) + openTickets,
    },
    loginHistory: listAdminLoginHistory().slice(0, 25),
  });
}

export async function POST(req: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Authorized administrator session required.' }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'change_password' | '2fa_setup' | '2fa_enable' | '2fa_disable';
    currentPassword?: string;
    newPassword?: string;
    code?: string;
  };

  if (body.action === 'change_password') {
    if (!body.currentPassword || !body.newPassword) {
      return NextResponse.json(
        { error: 'Enter both your current password and a new password.' },
        { status: 400 }
      );
    }
    const strength = validatePasswordStrength(body.newPassword);
    if (!strength.valid) {
      return NextResponse.json(
        { error: strength.error || 'Choose a stronger password.' },
        { status: 400 }
      );
    }
    const changed = changeAdminAccountPassword({
      adminId: admin.id,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });
    if (!changed.ok) {
      return NextResponse.json({ error: changed.error }, { status: 400 });
    }

    appendAdminActivityLog({
      admin,
      action: 'Changed Administrator Password',
      module: 'Admin Security',
      targetType: 'admin_account',
      targetId: admin.id,
      targetLabel: admin.email,
      reason: 'Self-service password rotation & session token refresh',
    });

    // Issue fresh session cookie for current browser after revoking older tokens
    const refreshedToken = signSessionToken({
      id: admin.id,
      name: admin.fullName,
      email: admin.email,
      role: 'admin',
      adminRole: admin.adminRole,
    });
    const res = NextResponse.json({
      ok: true,
      message: 'Administrator password updated and previous sessions revoked.',
    });
    res.cookies.set(SESSION_COOKIE_NAME, refreshedToken, getSessionCookieOptions(req));
    return res;
  }

  if (body.action === '2fa_setup' || body.action === '2fa_enable' || body.action === '2fa_disable') {
    const mode =
      body.action === '2fa_setup' ? 'setup' : body.action === '2fa_enable' ? 'enable' : 'disable';
    const result = configureAdminTwoFactor(admin.id, mode, body.code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    appendAdminActivityLog({
      admin,
      action: `Two-Factor Authentication: ${mode.toUpperCase()}`,
      module: 'Admin Security',
      targetType: 'admin_account',
      targetId: admin.id,
      targetLabel: admin.email,
    });

    return NextResponse.json(result);
  }

  return NextResponse.json({ error: 'Unsupported security action.' }, { status: 400 });
}

export async function DELETE(req: Request) {
  const admin = await getAuthenticatedAdmin({ touchActivity: false });
  if (admin) {
    bumpSessionVersion('admin', admin.email);
    recordAdminLoginHistory({
      adminId: admin.id,
      adminName: admin.fullName,
      emailOrUsername: admin.email,
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
      userAgent: req.headers.get('user-agent') || 'Browser',
      status: 'Logged Out',
      reason: 'Administrator initiated secure sign out',
    });
    appendAdminActivityLog({
      admin,
      action: 'Administrator Signed Out',
      module: 'Admin Security',
      targetType: 'admin_session',
      targetId: admin.id,
      targetLabel: admin.email,
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    ...getSessionCookieOptions(req),
    maxAge: 0,
  });
  return res;
}
