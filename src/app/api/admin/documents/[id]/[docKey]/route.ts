import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import { readSellerDocument, type SellerDocKey } from '@/lib/seller-store';
import { serverDb } from '@/lib/supabase-server';

const VALID_DOC_KEYS = new Set<SellerDocKey>([
  'aadhaar',
  'pan',
  'buildingPermit',
  'encumbrance',
]);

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

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; docKey: string }> }
) {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ error: 'Authorized administrator access required.' }, { status: 403 });
  }

  const { id, docKey } = await context.params;
  if (!VALID_DOC_KEYS.has(docKey as SellerDocKey)) {
    return NextResponse.json({ error: 'Invalid document key.' }, { status: 400 });
  }

  const doc = readSellerDocument(id, docKey as SellerDocKey);
  if (!doc) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(doc.buffer), {
    status: 200,
    headers: {
      'Content-Type': doc.mimeType,
      'Content-Disposition': `inline; filename="${doc.originalName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}
