import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import { listSellerRegistrations } from '@/lib/seller-store';
import { serverDb } from '@/lib/supabase-server';

async function isAuthorizedAdmin(): Promise<boolean> {
  const session = await getSessionUser();
  if (session?.role === 'admin') return true;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    try {
      const db = await serverDb();
      const { data: { user } } = await db.auth.getUser();
      if (user) {
        const { data: profile } = await db
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();
        if (profile?.is_admin) return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export async function GET() {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ error: 'Administrator authentication required.' }, { status: 403 });
  }

  return NextResponse.json({ registrations: listSellerRegistrations() });
}
