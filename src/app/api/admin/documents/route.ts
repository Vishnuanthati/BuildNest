import { NextRequest, NextResponse } from 'next/server';
import {
  createPlatformNotification,
  listVerificationDocuments,
  requireAdminPermission,
  updateVerificationDocument,
} from '@/lib/admin-store';
import { sendAdminPlatformEmail } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminPermission('documents:view');
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const status = sp.get('status') || 'All';
  const q = (sp.get('q') || '').trim().toLowerCase();

  const all = listVerificationDocuments();
  const filtered = all.filter((d) => {
    if (status !== 'All' && d.status !== status) return false;
    if (q && !`${d.id} ${d.ownerName} ${d.label} ${d.originalName} ${d.maskedIdentifier || ''}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  return NextResponse.json({
    documents: filtered,
    counts: {
      total: all.length,
      pending: all.filter((d) => d.status === 'Pending').length,
      underReview: all.filter((d) => d.status === 'Under Review').length,
      verified: all.filter((d) => d.status === 'Verified').length,
      rejected: all.filter((d) => d.status === 'Rejected').length,
      expired: all.filter((d) => d.status === 'Expired').length,
      missing: all.filter((d) => d.status === 'Missing').length,
      resubmitted: all.filter((d) => d.status === 'Resubmitted').length,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminPermission('documents:verify');
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'update_doc' | 'send_expiry_reminder';
    docId: string;
    status?: 'Pending' | 'Under Review' | 'Verified' | 'Rejected' | 'Expired' | 'Missing' | 'Resubmitted';
    expiresAt?: string;
    checklist?: any;
    internalNotes?: string;
  };

  if (!body.docId) {
    return NextResponse.json({ error: 'docId is required.' }, { status: 400 });
  }

  if (body.action === 'send_expiry_reminder') {
    const doc = listVerificationDocuments().find((d) => d.id === body.docId);
    if (!doc) return NextResponse.json({ error: 'Document not found.' }, { status: 404 });

    if (doc.ownerEmail) {
      createPlatformNotification(
        {
          audience: 'Selected sellers',
          targetEmails: [doc.ownerEmail],
          notificationType: 'Document expiry reminders',
          channels: ['in_app', 'email'],
          title: `Document Renewal Reminder: ${doc.label}`,
          message: `Your verification document "${doc.label}" requires renewal${doc.expiresAt ? ` (Expiry: ${doc.expiresAt})` : ''}.`,
        },
        auth.admin
      );
      await sendAdminPlatformEmail({
        to: doc.ownerEmail,
        subject: 'Verification Document Expiry Reminder – RealHouz',
        title: 'Document Renewal Required',
        paragraphs: [
          `Dear ${doc.ownerName},`,
          `Your verification document "${doc.label}" requires renewal to maintain your verified status on RealHouz.`,
        ],
        callout: doc.expiresAt ? `Recorded Expiry Date: ${doc.expiresAt}` : 'Please upload an updated copy.',
      });
    }
    return NextResponse.json({ ok: true });
  }

  const updated = updateVerificationDocument(
    body.docId,
    {
      status: body.status,
      expiresAt: body.expiresAt,
      checklist: body.checklist,
      internalNotes: body.internalNotes,
    },
    auth.admin
  );

  if (!updated) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, document: updated });
}
