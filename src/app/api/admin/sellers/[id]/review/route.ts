import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  appendAdminActivityLog,
  createPlatformNotification,
  getAuthenticatedAdmin,
} from '@/lib/admin-store';
import { hasAdminPermission } from '@/lib/admin-rbac';
import { sendSellerDecisionEmail } from '@/lib/mailer';
import {
  findSellerById,
  reviewSellerRegistration,
  type SellerDocKey,
  type SellerDocReviewStatus,
  updateSellerDocVerification,
} from '@/lib/seller-store';
import { serverDb } from '@/lib/supabase-server';

const reviewSchema = z.object({
  decision: z
    .enum([
      'Accepted',
      'Approved',
      'Declined',
      'Rejected',
      'Additional Documents Required',
      'Under Review',
    ])
    .optional(),
  reason: z.string().trim().max(1000).optional(),
  requestedCorrections: z.string().trim().max(1000).optional(),
  allowReReview: z.boolean().optional(),
  docReview: z
    .object({
      docKey: z.enum(['aadhaar', 'pan', 'buildingPermit', 'encumbrance']),
      status: z.enum(['Pending', 'Reviewed', 'Verified', 'Invalid', 'Replacement Requested']),
      notes: z.string().max(600).optional(),
    })
    .optional(),
});

async function resolveAdminActor() {
  const admin = await getAuthenticatedAdmin();
  if (admin && hasAdminPermission(admin, 'sellers:approve')) {
    return admin;
  }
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
        if (profile?.is_admin) {
          return {
            id: user.id,
            fullName: 'RealHouz Admin',
            email: user.email || 'admin@realhouz.in',
            roleLabel: 'Super Admin',
          };
        }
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
  const actor = await resolveAdminActor();
  if (!actor) {
    return NextResponse.json({ error: 'Authorized verification administrator required.' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const parsed = reviewSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid review payload.' }, { status: 400 });
    }

    const existing = findSellerById(id);
    if (!existing) {
      return NextResponse.json({ error: 'Seller registration request not found.' }, { status: 404 });
    }

    // Per-document review action
    if (parsed.data.docReview) {
      const { docKey, status, notes } = parsed.data.docReview;
      const updated = updateSellerDocVerification(id, docKey as SellerDocKey, {
        status: status as SellerDocReviewStatus,
        notes,
        reviewedBy: actor.fullName,
        reviewedAt: new Date().toISOString(),
      });
      appendAdminActivityLog({
        admin: actor,
        action: `Seller Document (${docKey}) -> ${status}`,
        module: 'Seller Approval Requests',
        targetType: 'seller_document',
        targetId: `${id}:${docKey}`,
        targetLabel: `${existing.name} · ${docKey}`,
        reason: notes,
      });
      return NextResponse.json({ ok: true, registration: updated });
    }

    if (!parsed.data.decision) {
      return NextResponse.json({ error: 'Specify a review decision.' }, { status: 400 });
    }

    const normalizedDecision =
      parsed.data.decision === 'Approved'
        ? 'Accepted'
        : parsed.data.decision === 'Rejected'
          ? 'Declined'
          : parsed.data.decision;

    if (
      !parsed.data.allowReReview &&
      existing.status !== 'Pending' &&
      existing.status !== 'Under Review' &&
      existing.status !== 'Additional Documents Required'
    ) {
      return NextResponse.json(
        { error: `This registration request is already ${existing.status}.` },
        { status: 409 }
      );
    }

    if (
      normalizedDecision === 'Additional Documents Required' &&
      !parsed.data.requestedCorrections &&
      !parsed.data.reason
    ) {
      return NextResponse.json(
        { error: 'Specify the required corrections or missing documents.' },
        { status: 400 }
      );
    }

    let emailNotification = existing.emailNotification;
    if (
      normalizedDecision === 'Accepted' ||
      normalizedDecision === 'Declined' ||
      normalizedDecision === 'Additional Documents Required'
    ) {
      emailNotification = await sendSellerDecisionEmail({
        to: existing.email,
        sellerName: existing.name,
        decision: normalizedDecision,
        reason:
          parsed.data.reason ||
          parsed.data.requestedCorrections ||
          'Submitted verification documents did not meet platform compliance requirements.',
      });

      createPlatformNotification(
        {
          audience: 'Selected sellers',
          targetEmails: [existing.email],
          notificationType: 'Seller approval updates',
          channels: ['in_app', 'email'],
          title:
            normalizedDecision === 'Accepted'
              ? 'Seller Registration Approved'
              : normalizedDecision === 'Additional Documents Required'
                ? 'Additional Documents Requested'
                : 'Seller Registration Update',
          message:
            normalizedDecision === 'Accepted'
              ? 'Your seller account is now active. You may sign in and list properties.'
              : parsed.data.requestedCorrections ||
                parsed.data.reason ||
                'Your seller verification status has been updated.',
        },
        actor as any
      );
    }

    const registration = reviewSellerRegistration(
      id,
      normalizedDecision,
      actor.email,
      emailNotification,
      {
        adminName: actor.fullName,
        remarks: parsed.data.reason,
        requestedCorrections: parsed.data.requestedCorrections,
        allowReReview: parsed.data.allowReReview,
      }
    );

    appendAdminActivityLog({
      admin: actor,
      action: `Seller Request Decision: ${normalizedDecision}`,
      module: 'Seller Approval Requests',
      targetType: 'seller',
      targetId: existing.id,
      targetLabel: `${existing.name} (${existing.email})`,
      previousValue: { status: existing.status },
      updatedValue: { status: normalizedDecision },
      reason: parsed.data.reason || parsed.data.requestedCorrections,
    });

    return NextResponse.json({ registration, emailNotification });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to review seller request.' },
      { status: 500 }
    );
  }
}
