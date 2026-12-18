import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import {
  createAdminOrSellerProperty,
  createSupportTicket,
  createUserReview,
  getPlatformSettings,
  listAllAdminProperties,
  listBuilders,
  listCmsSections,
  listLabourCategories,
  listMaterials,
  listPlatformNotifications,
  listPlatformReviews,
  listSupportTickets,
  upsertPropertyVisit,
} from '@/lib/admin-store';
import { findSellerByEmail } from '@/lib/seller-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSessionUser();
  const settings = getPlatformSettings();
  const publishedProperties = listAllAdminProperties().filter(
    (p) => p.publicationStatus === 'Published'
  );
  const cmsSections = listCmsSections()
    .filter((s) => s.status === 'Published')
    .reduce(
      (acc, s) => {
        acc[s.key] = s.fields;
        return acc;
      },
      {} as Record<string, Record<string, any>>
    );

  const materials = listMaterials().filter((m) => !m.archived);
  const labour = listLabourCategories().filter((l) => l.active);
  const builders = listBuilders().filter(
    (b) => b.verificationStatus === 'Verified' && b.accountStatus === 'Active' && b.recommendationEligible
  );
  const approvedReviews = listPlatformReviews().filter((r) => r.moderationStatus === 'Approved');

  const userTickets = session
    ? listSupportTickets().filter(
        (t) => t.requesterId === session.id || t.requesterEmail.toLowerCase() === session.email.toLowerCase()
      )
    : [];

  const userNotifications = session
    ? listPlatformNotifications()
        .filter(
          (n) =>
            n.deliveryStatus === 'Sent' &&
            (n.audience === 'All users' ||
              (session.role === 'seller' && (n.audience === 'All sellers' || n.audience === 'Approved sellers')) ||
              n.targetEmails.some((e) => e.toLowerCase() === session.email.toLowerCase()))
        )
        .slice(0, 15)
    : [];

  return NextResponse.json({
    general: settings.general,
    studioRates: {
      qualityRatesPerSqFt: settings.studio.qualityRatesPerSqFt,
      locationMultipliers: settings.studio.locationMultipliers,
      defaultContingencyPct: settings.studio.defaultContingencyPct,
      cementBagsPerSqFt: settings.studio.cementBagsPerSqFt,
      steelKgPerSqFt: settings.studio.steelKgPerSqFt,
      bricksPerSqFt: settings.studio.bricksPerSqFt,
    },
    materials,
    labour,
    builders,
    publishedProperties,
    cms: cmsSections,
    approvedReviews,
    userTickets,
    userNotifications,
  });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  const body = (await req.json().catch(() => ({}))) as {
    action: 'submit_seller_property' | 'submit_support_ticket' | 'record_visit' | 'submit_review';
    payload?: any;
  };
  const p = body.payload || {};

  if (body.action === 'submit_seller_property') {
    if (!session || (session.role !== 'seller' && session.role !== 'admin')) {
      return NextResponse.json(
        { error: 'An approved seller account is required to submit property listings.' },
        { status: 403 }
      );
    }

    if (session.role === 'seller') {
      const sellerRec = findSellerByEmail(session.email);
      if (
        !sellerRec ||
        sellerRec.status !== 'Accepted' ||
        sellerRec.accountStatus === 'Suspended' ||
        sellerRec.accountStatus === 'Blocked' ||
        sellerRec.accountStatus === 'Deactivated'
      ) {
        return NextResponse.json(
          { error: 'Your seller account is restricted from publishing new property listings.' },
          { status: 403 }
        );
      }
    }

    if (!p.name || !p.description) {
      return NextResponse.json({ error: 'Property name and description are required.' }, { status: 400 });
    }

    const created = createAdminOrSellerProperty({
      name: p.name,
      category: p.category || (p.kind === 'villa' ? 'Villa' : 'Residential Plot'),
      kind: p.kind || 'plot',
      purpose: p.purpose || 'Buy',
      sellerId: session.id,
      sellerName: session.name,
      sellerEmail: session.email,
      locality: p.locality || 'Kokapet',
      district: p.district || 'Rangareddy',
      price: Number(p.price || 7500000),
      plotAreaSqFt: Number(p.plotAreaSqFt || 2000),
      builtUpAreaSqFt: p.builtUpAreaSqFt ? Number(p.builtUpAreaSqFt) : undefined,
      widthFt: Number(p.widthFt || 40),
      depthFt: Number(p.depthFt || 50),
      facing: p.facing || 'East',
      roadWidthFt: Number(p.roadWidthFt || 40),
      bedrooms: p.bedrooms ? Number(p.bedrooms) : undefined,
      bathrooms: p.bathrooms ? Number(p.bathrooms) : undefined,
      floors: p.floors ? Number(p.floors) : undefined,
      approvalAuthority: p.approvalAuthority || 'HMDA',
      reraRegistered: Boolean(p.reraRegistered),
      reraNumber: p.reraNumber,
      description: p.description,
      sample: false,
      submittedBySeller: true,
    });

    return NextResponse.json(
      {
        ok: true,
        property: created,
        message: 'Property submitted for administrator review before publication.',
      },
      { status: 201 }
    );
  }

  if (body.action === 'submit_support_ticket') {
    if (!p.subject || !p.description) {
      return NextResponse.json({ error: 'Subject and description are required.' }, { status: 400 });
    }
    const ticket = createSupportTicket({
      requesterId: session?.id || 'guest',
      requesterName: session?.name || p.name || 'Visitor',
      requesterEmail: session?.email || p.email || 'visitor@realhouz.in',
      requesterRole: session?.role === 'seller' ? 'seller' : session ? 'buyer' : 'guest',
      category: p.category || 'General enquiry',
      subject: p.subject,
      description: p.description,
    });
    return NextResponse.json({ ok: true, ticket }, { status: 201 });
  }

  if (body.action === 'record_visit') {
    const visit = upsertPropertyVisit({
      userId: session?.id || p.userId || 'guest',
      userName: session?.name || p.userName || 'Prospective Buyer',
      userEmail: session?.email || p.userEmail || 'buyer@realhouz.in',
      userPhone: p.userPhone || '',
      propertyId: p.propertyId,
      propertyName: p.propertyName || 'Property Listing',
      propertyLocality: p.propertyLocality || 'Telangana',
      scheduledDate: p.scheduledDate,
      scheduledTime: p.scheduledTime || '10:30 AM',
      visitType: p.visitType || 'Physical',
      notes: p.notes,
    });
    return NextResponse.json({ ok: true, visit }, { status: 201 });
  }

  if (body.action === 'submit_review') {
    if (!session) {
      return NextResponse.json({ error: 'Sign in to submit a verified review.' }, { status: 401 });
    }
    const review = createUserReview({
      userId: session.id,
      userName: session.name,
      entityType: p.entityType || 'Property',
      entityId: p.entityId || 'platform',
      entityName: p.entityName || 'RealHouz',
      rating: Number(p.rating || 5),
      content: p.content || '',
    });
    return NextResponse.json({ ok: true, review }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unsupported sync action.' }, { status: 400 });
}
