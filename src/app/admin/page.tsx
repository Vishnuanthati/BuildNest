import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin, getPlatformSettings } from '@/lib/admin-store';
import type { AdminSectionId } from '@/lib/admin-types';
import AdminShell from '@/components/admin/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; filter?: string }>;
}) {
  const admin = await getAuthenticatedAdmin({ touchActivity: true });
  if (!admin) {
    redirect('/admin/signin?reason=unauthorized');
  }

  const params = await searchParams;
  const settings = getPlatformSettings();

  return (
    <AdminShell
      initialAdmin={admin}
      initialSection={(params.section as AdminSectionId) || 'dashboard'}
      initialFilter={params.filter || ''}
      inactivityTimeoutMinutes={settings.security.sessionInactivityTimeoutMinutes || 60}
    />
  );
}
