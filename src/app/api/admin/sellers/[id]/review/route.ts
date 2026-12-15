import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth-server';
import { sendSellerDecisionEmail } from '@/lib/mailer';
import { findSellerById, reviewSellerRegistration } from '@/lib/seller-store';
import { serverDb } from '@/lib/supabase-server';

const reviewSchema = z.object({
  decision: z.enum(['Accepted', 'Declined']),
});

async function getAuthorizedAdminEmail(): Promise<string | null> {
  const session = await getSessionUser();
  if (session?.role === 'admin') return session.email;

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
        if (profile?.is_admin) return user.email || 'admin@buildvista.in';
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminEmail = await getAuthorizedAdminEmail();
  if (!adminEmail) {
    return NextResponse.json({ error: 'Administrator authentication required.' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const parsed = reviewSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid review decision.' }, { status: 400 });
    }

    const existing = findSellerById(id);
    if (!existing) {
      return NextResponse.json({ error: 'Seller registration request not found.' }, { status: 404 });
    }
    if (existing.status !== 'Pending') {
      return NextResponse.json(
        { error: `This registration request is already ${existing.status}.` },
        { status: 409 }
      );
    }

    const emailNotification = await sendSellerDecisionEmail({
      to: existing.email,
      sellerName: existing.name,
      decision: parsed.data.decision,
    });

    const registration = reviewSellerRegistration(
      id,
      parsed.data.decision,
      adminEmail,
      emailNotification
    );

    return NextResponse.json({ registration, emailNotification });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to review seller request.' },
      { status: 500 }
    );
  }
}
