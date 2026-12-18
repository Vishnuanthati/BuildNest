import { NextRequest, NextResponse } from 'next/server';
import { hasAdminPermission } from '@/lib/admin-rbac';
import {
  appendAdminActivityLog,
  createAdminOrSellerProperty,
  createPlatformNotification,
  getPlatformSettings,
  listAllAdminProperties,
  requireAdminPermission,
  savePlatformSettings,
  updateAdminProperty,
} from '@/lib/admin-store';
import { sendAdminPlatformEmail } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminPermission('properties:view');
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim().toLowerCase();
  const category = sp.get('category') || 'All';
  const kind = sp.get('kind') || 'All';
  const seller = (sp.get('seller') || '').trim().toLowerCase();
  const district = sp.get('district') || 'All';
  const locality = sp.get('locality') || 'All';
  const minPrice = sp.get('minPrice') ? Number(sp.get('minPrice')) : undefined;
  const maxPrice = sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined;
  const minArea = sp.get('minArea') ? Number(sp.get('minArea')) : undefined;
  const approvalAuthority = sp.get('approvalAuthority') || 'All';
  const verificationStatus = sp.get('verificationStatus') || 'All';
  const availability = sp.get('availability') || 'All';
  const publication = sp.get('publication') || 'All';
  const purpose = sp.get('purpose') || 'All';
  const featured = sp.get('featured') || 'All';
  const listingOrigin = sp.get('origin') || 'All'; // 'All' | 'genuine' | 'sample'
  const duplicatesOnly = sp.get('duplicatesOnly') === '1';
  const pricingAlertsOnly = sp.get('pricingAlertsOnly') === '1';
  const page = Math.max(1, Number(sp.get('page') || 1));
  const pageSize = Math.min(200, Math.max(5, Number(sp.get('pageSize') || 15)));

  const all = listAllAdminProperties();
  const filtered = all.filter((p) => {
    if (q && !`${p.id} ${p.name} ${p.locality} ${p.district} ${p.sellerName} ${p.sellerEmail}`.toLowerCase().includes(q)) {
      return false;
    }
    if (category !== 'All' && p.category !== category) return false;
    if (kind !== 'All' && p.kind !== kind) return false;
    if (seller && !`${p.sellerName} ${p.sellerEmail}`.toLowerCase().includes(seller)) return false;
    if (district !== 'All' && p.district !== district) return false;
    if (locality !== 'All' && p.locality !== locality) return false;
    if (minPrice !== undefined && p.price < minPrice) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (minArea !== undefined && p.plotAreaSqFt < minArea) return false;
    if (approvalAuthority !== 'All' && p.approvalAuthority !== approvalAuthority) return false;
    if (verificationStatus !== 'All' && p.verificationStatus !== verificationStatus) return false;
    if (availability !== 'All' && p.availabilityStatus !== availability) return false;
    if (publication !== 'All' && p.publicationStatus !== publication) return false;
    if (purpose !== 'All' && p.purpose !== purpose) return false;
    if (featured === 'Yes' && !p.featured) return false;
    if (featured === 'No' && p.featured) return false;
    if (listingOrigin === 'genuine' && p.sample) return false;
    if (listingOrigin === 'sample' && !p.sample) return false;
    if (duplicatesOnly && !p.duplicateFlag) return false;
    if (pricingAlertsOnly && !p.pricingAlert) return false;
    return true;
  });

  if (sp.get('export') === 'csv') {
    const header = [
      'Property ID',
      'Name',
      'Category',
      'Purpose',
      'Locality',
      'District',
      'Price (INR)',
      'Price/SqFt',
      'Plot Area (SqFt)',
      'Dimensions',
      'Facing',
      'Authority',
      'Availability',
      'Publication',
      'Origin',
      'Seller',
    ];
    const rows = filtered.map((p) => [
      p.id,
      p.name,
      p.category,
      p.purpose,
      p.locality,
      p.district,
      String(p.price),
      String(p.pricePerSqFt),
      String(p.plotAreaSqFt),
      p.plotDimensions,
      p.facing,
      p.approvalAuthority,
      p.availabilityStatus,
      p.publicationStatus,
      p.sample ? 'Sample Fixture' : 'Genuine Listing',
      `${p.sellerName} <${p.sellerEmail}>`,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    appendAdminActivityLog({
      admin: auth.admin,
      action: 'Exported Property Inventory (CSV)',
      module: 'Property Management',
      targetType: 'properties_export',
      targetId: 'csv',
      targetLabel: `${filtered.length} property records`,
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="realhouz-properties.csv"',
      },
    });
  }

  const total = filtered.length;
  const items = filtered.slice((page - 1) * pageSize, page * pageSize);
  const settings = getPlatformSettings();

  return NextResponse.json({
    properties: items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    facets: {
      districts: Array.from(new Set(all.map((p) => p.district))).sort(),
      localities: Array.from(new Set(all.map((p) => p.locality))).sort(),
      categories: settings.property.categories,
      amenities: settings.property.supportedAmenities,
    },
    counts: {
      all: all.length,
      genuine: all.filter((p) => !p.sample).length,
      samples: all.filter((p) => p.sample).length,
      pendingApprovals: all.filter((p) => p.publicationStatus === 'Pending Review').length,
      featured: all.filter((p) => p.featured).length,
      duplicates: all.filter((p) => p.duplicateFlag).length,
      pricingAlerts: all.filter((p) => Boolean(p.pricingAlert)).length,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminPermission('properties:manage');
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action:
      | 'create'
      | 'update'
      | 'approve_publish'
      | 'reject'
      | 'request_changes'
      | 'save_review_notes'
      | 'bulk_action'
      | 'manage_taxonomy';
    propertyId?: string;
    propertyIds?: string[];
    bulkType?: 'archive' | 'publish_approved' | 'feature' | 'unfeature';
    payload?: any;
    reason?: string;
    reviewNotes?: string;
    categories?: any[];
    amenities?: string[];
  };

  if (body.action === 'create') {
    const p = body.payload || {};
    if (!p.name || !p.locality || !p.district) {
      return NextResponse.json(
        { error: 'Property name, locality, and district are required.' },
        { status: 400 }
      );
    }
    const created = createAdminOrSellerProperty(
      {
        name: p.name,
        category: p.category || 'Residential Plot',
        kind: p.kind || 'plot',
        purpose: p.purpose || 'Buy',
        sellerName: p.sellerName || auth.admin.fullName,
        sellerEmail: p.sellerEmail || auth.admin.email,
        locality: p.locality,
        district: p.district,
        price: Number(p.price || 5000000),
        plotAreaSqFt: Number(p.plotAreaSqFt || 2000),
        builtUpAreaSqFt: p.builtUpAreaSqFt ? Number(p.builtUpAreaSqFt) : undefined,
        widthFt: Number(p.widthFt || 40),
        depthFt: Number(p.depthFt || 50),
        facing: p.facing || 'East',
        roadWidthFt: Number(p.roadWidthFt || 40),
        floors: p.floors ? Number(p.floors) : undefined,
        bedrooms: p.bedrooms ? Number(p.bedrooms) : undefined,
        bathrooms: p.bathrooms ? Number(p.bathrooms) : undefined,
        amenities: Array.isArray(p.amenities) ? p.amenities : ['Paved 40 ft road'],
        description: p.description || 'Verified Telangana property listing.',
        images: Array.isArray(p.images) && p.images.length ? p.images : undefined,
        approvalAuthority: p.approvalAuthority || 'HMDA',
        reraRegistered: Boolean(p.reraRegistered),
        reraNumber: p.reraNumber,
        featured: Boolean(p.featured),
        sample: Boolean(p.sample ?? false),
        submittedBySeller: false,
      },
      auth.admin
    );
    return NextResponse.json({ ok: true, property: created }, { status: 201 });
  }

  if (body.action === 'manage_taxonomy') {
    const settings = getPlatformSettings();
    const updated = savePlatformSettings(
      {
        property: {
          ...settings.property,
          ...(Array.isArray(body.categories) ? { categories: body.categories } : {}),
          ...(Array.isArray(body.amenities) ? { supportedAmenities: body.amenities } : {}),
        },
      },
      auth.admin,
      'Updated property categories & amenities'
    );
    return NextResponse.json({ ok: true, propertySettings: updated.property });
  }

  if (body.action === 'bulk_action' && Array.isArray(body.propertyIds)) {
    // Strictly prevent bypassing individual verification via bulk approval of unverified listings
    const all = listAllAdminProperties();
    let count = 0;
    for (const pid of body.propertyIds) {
      const target = all.find((x) => x.id === pid);
      if (!target) continue;
      if (body.bulkType === 'archive') {
        updateAdminProperty(pid, { publicationStatus: 'Archived' }, auth.admin, body.reason || 'Bulk archive');
        count++;
      } else if (body.bulkType === 'publish_approved') {
        if (target.verificationStatus !== 'Verified') continue; // Enforce verification requirement!
        updateAdminProperty(pid, { publicationStatus: 'Published' }, auth.admin, 'Bulk publish verified listing');
        count++;
      } else if (body.bulkType === 'feature') {
        updateAdminProperty(pid, { featured: true }, auth.admin, 'Bulk mark featured');
        count++;
      } else if (body.bulkType === 'unfeature') {
        updateAdminProperty(pid, { featured: false }, auth.admin, 'Bulk remove featured');
        count++;
      }
    }
    return NextResponse.json({ ok: true, updatedCount: count });
  }

  if (!body.propertyId) {
    return NextResponse.json({ error: 'propertyId is required.' }, { status: 400 });
  }

  if (
    body.action === 'approve_publish' ||
    body.action === 'reject' ||
    body.action === 'request_changes'
  ) {
    if (!hasAdminPermission(auth.admin, 'properties:approve')) {
      return NextResponse.json(
        { error: 'Property approval permission required.' },
        { status: 403 }
      );
    }
    const target = listAllAdminProperties().find((p) => p.id === body.propertyId);
    if (!target) return NextResponse.json({ error: 'Property not found.' }, { status: 404 });

    if (body.action === 'reject' && !body.reason?.trim()) {
      return NextResponse.json({ error: 'Enter a rejection reason.' }, { status: 400 });
    }

    const nextPatch =
      body.action === 'approve_publish'
        ? {
            publicationStatus: 'Published' as const,
            verificationStatus: 'Verified' as const,
            buildingPermitStatus: 'Verified' as const,
            encumbranceStatus: 'Verified' as const,
            reviewNotes: body.reviewNotes ?? target.reviewNotes,
          }
        : body.action === 'reject'
          ? {
              publicationStatus: 'Rejected' as const,
              verificationStatus: 'Rejected' as const,
              rejectionReason: body.reason,
              reviewNotes: body.reviewNotes ?? target.reviewNotes,
            }
          : {
              publicationStatus: 'Changes Requested' as const,
              verificationStatus: 'Corrections Needed' as const,
              rejectionReason: body.reason,
              reviewNotes: body.reviewNotes ?? body.reason,
            };

    const updated = updateAdminProperty(
      body.propertyId,
      nextPatch,
      auth.admin,
      body.reason || body.reviewNotes || body.action
    );

    if (!target.sample && target.sellerEmail) {
      const notifTitle =
        body.action === 'approve_publish'
          ? `Property Approved & Published: ${target.name}`
          : body.action === 'reject'
            ? `Property Listing Rejected: ${target.name}`
            : `Modifications Requested: ${target.name}`;
      const notifMsg =
        body.action === 'approve_publish'
          ? `Your listing "${target.name}" (${target.locality}) is now live across RealHouz Discover.`
          : `Reason / Notes: ${body.reason || body.reviewNotes || 'Review compliance notes.'}`;

      createPlatformNotification(
        {
          audience: 'Selected sellers',
          targetEmails: [target.sellerEmail],
          notificationType: 'Property approval updates',
          channels: ['in_app', 'email'],
          title: notifTitle,
          message: notifMsg,
        },
        auth.admin
      );

      await sendAdminPlatformEmail({
        to: target.sellerEmail,
        subject: `${notifTitle} – RealHouz`,
        title: notifTitle,
        paragraphs: [`Dear ${target.sellerName},`, notifMsg],
      });
    }

    return NextResponse.json({ ok: true, property: updated });
  }

  if (body.action === 'save_review_notes') {
    const updated = updateAdminProperty(
      body.propertyId,
      { reviewNotes: body.reviewNotes || '' },
      auth.admin,
      'Saved internal property review notes'
    );
    return NextResponse.json({ ok: true, property: updated });
  }

  if (body.action === 'update') {
    const updated = updateAdminProperty(
      body.propertyId,
      body.payload || {},
      auth.admin,
      body.reason || 'Administrative property edit'
    );
    if (!updated) return NextResponse.json({ error: 'Property not found.' }, { status: 404 });
    return NextResponse.json({ ok: true, property: updated });
  }

  return NextResponse.json({ error: 'Unsupported property action.' }, { status: 400 });
}
