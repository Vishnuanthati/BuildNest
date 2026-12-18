import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth-server';
import { getAuthenticatedAdmin } from '@/lib/admin-store';
import AdminSignInView from '@/components/admin/admin-signin-view';

export const dynamic = 'force-dynamic';

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  const admin = await getAuthenticatedAdmin({ touchActivity: false });
  if (admin) {
    redirect('/admin');
  }

  const session = await getSessionUser();
  const params = await searchParams;
  const nonAdminRole =
    session && session.role !== 'admin' ? session.role : undefined;

  return (
    <AdminSignInView
      initialReason={params.reason}
      blockedUserRole={nonAdminRole}
      blockedUserEmail={nonAdminRole ? session?.email : undefined}
    />
  );
}
