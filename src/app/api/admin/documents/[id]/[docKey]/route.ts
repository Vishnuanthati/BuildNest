import { NextRequest, NextResponse } from 'next/server';
import { hasAdminPermission } from '@/lib/admin-rbac';
import { appendAdminActivityLog, getAuthenticatedAdmin } from '@/lib/admin-store';
import { readSellerDocument, type SellerDocKey } from '@/lib/seller-store';
import { serverDb } from '@/lib/supabase-server';

const VALID_DOC_KEYS = new Set<SellerDocKey>([
  'aadhaar',
  'pan',
  'buildingPermit',
  'encumbrance',
]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string; docKey: string }> }
) {
  const isDownload = req.nextUrl.searchParams.get('download') === '1';
  const admin = await getAuthenticatedAdmin();

  let authorized = false;
  if (admin) {
    authorized = isDownload
      ? hasAdminPermission(admin, 'documents:download')
      : hasAdminPermission(admin, 'documents:view') || hasAdminPermission(admin, 'sellers:view');
  } else if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    try {
      const db = await serverDb();
      const { data: { user } } = await db.auth.getUser();
      if (user) {
        const { data: profile } = await db
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();
        if (profile?.is_admin) authorized = true;
      }
    } catch {
      authorized = false;
    }
  }

  if (!authorized) {
    return NextResponse.json(
      { error: 'Authorized administrator document permission required.' },
      { status: 403 }
    );
  }

  const { id, docKey } = await context.params;
  if (!VALID_DOC_KEYS.has(docKey as SellerDocKey)) {
    return NextResponse.json({ error: 'Invalid document key.' }, { status: 400 });
  }

  const doc = readSellerDocument(id, docKey as SellerDocKey);
  if (!doc) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  if (admin) {
    appendAdminActivityLog({
      admin,
      action: isDownload ? 'Downloaded Sensitive Verification Document' : 'Accessed Verification Document Preview',
      module: 'Document Verification',
      targetType: 'seller_document',
      targetId: `${id}:${docKey}`,
      targetLabel: `${docKey} (${doc.originalName})`,
    });
  }

  return new NextResponse(new Uint8Array(doc.buffer), {
    status: 200,
    headers: {
      'Content-Type': doc.mimeType,
      'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${doc.originalName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}
