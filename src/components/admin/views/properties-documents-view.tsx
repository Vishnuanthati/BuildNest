'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  Plus,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { hasAdminPermission } from '@/lib/admin-rbac';
import type {
  AdminAccountDTO,
  AdminPropertyRecord,
  ExtendedPropertyCategory,
  VerificationDocumentRecord,
} from '@/lib/admin-types';

const ALL_CATEGORIES: ExtendedPropertyCategory[] = [
  'Residential Plot',
  'Commercial Plot',
  'Villa',
  'Independent House',
  'Apartment',
  'Commercial Building',
  'Office Space',
  'Agricultural Land',
  'Rental Property',
];

export default function PropertiesDocumentsView({
  mode,
  admin,
  initialFilter = '',
  onRefreshBadges,
  notify,
}: {
  mode: 'properties' | 'property-approvals' | 'documents';
  admin: AdminAccountDTO;
  initialFilter?: string;
  onRefreshBadges: () => Promise<void>;
  notify: (msg: string) => void;
}) {
  // ---------------- PROPERTIES STATE ----------------
  const [properties, setProperties] = useState<AdminPropertyRecord[]>([]);
  const [totalProps, setTotalProps] = useState(0);
  const [counts, setCounts] = useState<any>({});
  const [facets, setFacets] = useState<{ districts: string[]; localities: string[]; categories: string[]; amenities: string[] }>({
    districts: [],
    localities: [],
    categories: ALL_CATEGORIES,
    amenities: [],
  });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [kindFilter, setKindFilter] = useState(() =>
    ['plot', 'villa', 'apartment', 'office', 'shop'].includes(initialFilter) ? initialFilter : 'All'
  );
  const [districtFilter, setDistrictFilter] = useState('All');
  const [purposeFilter, setPurposeFilter] = useState(() =>
    initialFilter === 'Rent' ? 'Rent' : 'All'
  );
  const [availabilityFilter, setAvailabilityFilter] = useState(() =>
    ['Available', 'Reserved', 'Sold', 'Rented'].includes(initialFilter) ? initialFilter : 'All'
  );
  const [publicationFilter, setPublicationFilter] = useState(() =>
    mode === 'property-approvals' ? 'Pending Review' : 'All'
  );
  const [originFilter, setOriginFilter] = useState<'All' | 'genuine' | 'sample'>('All');
  const [featuredFilter, setFeaturedFilter] = useState('All');
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [pricingAlertsOnly, setPricingAlertsOnly] = useState(false);
  const [selectedPropIds, setSelectedPropIds] = useState<string[]>([]);

  const [propModal, setPropModal] = useState<Partial<AdminPropertyRecord> | null>(() =>
    initialFilter === 'create'
      ? {
          name: '',
          category: 'Residential Plot',
          kind: 'plot',
          purpose: 'Buy',
          locality: 'Kokapet',
          district: 'Rangareddy',
          price: 8500000,
          plotAreaSqFt: 2400,
          widthFt: 40,
          depthFt: 60,
          facing: 'East',
          roadWidthFt: 40,
          approvalAuthority: 'HMDA',
          reraRegistered: true,
          featured: false,
          sample: false,
          description: '',
        }
      : null
  );
  const [reviewNotesDraft, setReviewNotesDraft] = useState<Record<string, string>>({});

  // ---------------- DOCUMENTS STATE ----------------
  const [documents, setDocuments] = useState<VerificationDocumentRecord[]>([]);
  const [docCounts, setDocCounts] = useState<any>({});
  const [docStatusTab, setDocStatusTab] = useState('All');
  const [docSearch, setDocSearch] = useState('');
  const [activeDoc, setActiveDoc] = useState<VerificationDocumentRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (mode === 'property-approvals') {
      setPublicationFilter('Pending Review');
    } else if (mode === 'properties') {
      setPublicationFilter('All');
    }
  }, [mode]);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: '15',
        category: categoryFilter,
        kind: kindFilter,
        district: districtFilter,
        purpose: purposeFilter,
        availability: availabilityFilter,
        publication: mode === 'property-approvals' ? 'Pending Review' : publicationFilter,
        origin: originFilter,
        featured: featuredFilter,
      });
      if (q.trim()) qs.set('q', q.trim());
      if (duplicatesOnly) qs.set('duplicatesOnly', '1');
      if (pricingAlertsOnly) qs.set('pricingAlertsOnly', '1');

      const res = await fetch(`/api/admin/properties?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load properties.');
      setProperties(data.properties ?? []);
      setTotalProps(data.total ?? 0);
      setCounts(data.counts ?? {});
      if (data.facets) setFacets(data.facets);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load properties.');
    } finally {
      setLoading(false);
    }
  }, [
    availabilityFilter,
    categoryFilter,
    districtFilter,
    duplicatesOnly,
    featuredFilter,
    kindFilter,
    mode,
    notify,
    originFilter,
    page,
    pricingAlertsOnly,
    publicationFilter,
    purposeFilter,
    q,
  ]);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status: docStatusTab });
      if (docSearch.trim()) qs.set('q', docSearch.trim());
      const res = await fetch(`/api/admin/documents?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load verification documents.');
      setDocuments(data.documents ?? []);
      setDocCounts(data.counts ?? {});
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  }, [docSearch, docStatusTab, notify]);

  useEffect(() => {
    if (mode === 'documents') void loadDocuments();
    else void loadProperties();
  }, [loadDocuments, loadProperties, mode]);

  async function postPropertyAction(body: Record<string, unknown>, msg: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Property action failed.');
      notify(msg);
      await loadProperties();
      await onRefreshBadges();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Property action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function postDocumentAction(body: Record<string, unknown>, msg: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Document update failed.');
      notify(msg);
      await loadDocuments();
      if (data.document && activeDoc?.id === data.document.id) {
        setActiveDoc(data.document);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Document update failed.');
    } finally {
      setBusy(false);
    }
  }

  const canManageProps = hasAdminPermission(admin, 'properties:manage');
  const canApproveProps = hasAdminPermission(admin, 'properties:approve');
  const canVerifyDocs = hasAdminPermission(admin, 'documents:verify');

  return (
    <div className="space-y-5">
      {/* =====================================================================
          SECTION 7 & 8: PROPERTY MANAGEMENT & PROPERTY APPROVAL REQUESTS
      ===================================================================== */}
      {(mode === 'properties' || mode === 'property-approvals') && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
                {mode === 'property-approvals' ? 'Pre-Publication Compliance Gate' : 'Telangana Marketplace Inventory'}
              </span>
              <h1 className="mt-1 text-2xl font-bold text-[#1C1710]">
                {mode === 'property-approvals'
                  ? `Property Approval Requests (${totalProps})`
                  : `Property Management (${totalProps})`}
              </h1>
              <p className="text-xs text-[#6B5E48]">
                {mode === 'property-approvals'
                  ? 'Seller approval and listing approval are strictly separated. Verify ownership, authority approvals, dimensions, and pricing before publishing to Discover.'
                  : `Genuine Listings: ${counts.genuine ?? 0} · Fictional Samples (Separated): ${counts.samples ?? 0} · Featured: ${counts.featured ?? 0}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mode === 'properties' && (
                <>
                  <a
                    href={`/api/admin/properties?export=csv&origin=${originFilter}&category=${encodeURIComponent(categoryFilter)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] px-3.5 py-2 text-xs font-semibold text-[#1C1710] hover:border-[#926C15]"
                  >
                    <Download size={14} className="text-[#926C15]" />
                    Export CSV
                  </a>
                  {canManageProps && (
                    <button
                      type="button"
                      onClick={() =>
                        setPropModal({
                          name: '',
                          category: 'Residential Plot',
                          kind: 'plot',
                          purpose: 'Buy',
                          locality: 'Kokapet',
                          district: 'Rangareddy',
                          price: 7500000,
                          plotAreaSqFt: 2000,
                          widthFt: 40,
                          depthFt: 50,
                          facing: 'East',
                          roadWidthFt: 40,
                          approvalAuthority: 'HMDA',
                          reraRegistered: true,
                          featured: false,
                          sample: false,
                          description: '',
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white hover:bg-[#76550F]"
                    >
                      <Plus size={14} />
                      Add Property Listing
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={() => void loadProperties()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-xs font-semibold text-[#926C15]"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* 7.4 Comprehensive Property Filters */}
          {mode === 'properties' && (
            <div className="space-y-3 rounded-2xl border border-[#E6DEC8] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Genuine vs Sample Strict Separation Toggle */}
                <div className="inline-flex rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-1">
                  {(
                    [
                      ['All', `All (${counts.all ?? 0})`],
                      ['genuine', `Genuine Marketplace (${counts.genuine ?? 0})`],
                      ['sample', `Fictional Samples (${counts.samples ?? 0})`],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setOriginFilter(val);
                        setPage(1);
                      }}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        originFilter === val ? 'bg-[#926C15] text-white' : 'text-[#4F4535]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={duplicatesOnly}
                      onChange={(e) => setDuplicatesOnly(e.target.checked)}
                      className="accent-[#926C15]"
                    />
                    <span>Duplicates ({counts.duplicates ?? 0})</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pricingAlertsOnly}
                      onChange={(e) => setPricingAlertsOnly(e.target.checked)}
                      className="accent-[#926C15]"
                    />
                    <span>Pricing Inconsistencies ({counts.pricingAlerts ?? 0})</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search ID, title, seller, locality…"
                  className="col-span-2 rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5 text-xs"
                />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-2.5 py-1.5 text-xs"
                >
                  <option value="All">All Categories</option>
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-2.5 py-1.5 text-xs"
                >
                  <option value="All">All Districts</option>
                  {facets.districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value)}
                  className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-2.5 py-1.5 text-xs"
                >
                  {['All', 'Available', 'Reserved', 'Sold', 'Rented'].map((s) => (
                    <option key={s} value={s}>
                      {s === 'All' ? 'Any Availability' : s}
                    </option>
                  ))}
                </select>
                <select
                  value={publicationFilter}
                  onChange={(e) => setPublicationFilter(e.target.value)}
                  className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-2.5 py-1.5 text-xs"
                >
                  {['All', 'Published', 'Pending Review', 'Unpublished', 'Rejected', 'Changes Requested', 'Archived'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s === 'All' ? 'Any Publication' : s}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Bulk Actions Bar */}
              {canManageProps && selectedPropIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#926C15]/40 bg-[#F5EFE0] p-2.5 text-xs">
                  <strong>{selectedPropIds.length} selected</strong>
                  <button
                    type="button"
                    onClick={async () => {
                      await postPropertyAction(
                        { action: 'bulk_action', propertyIds: selectedPropIds, bulkType: 'feature' },
                        'Marked selected properties as Featured.'
                      );
                      setSelectedPropIds([]);
                    }}
                    className="rounded bg-[#926C15] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Mark Featured
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await postPropertyAction(
                        { action: 'bulk_action', propertyIds: selectedPropIds, bulkType: 'publish_approved' },
                        'Published verified listings (unverified items skipped per compliance policy).'
                      );
                      setSelectedPropIds([]);
                    }}
                    className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Publish Verified Only
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await postPropertyAction(
                        { action: 'bulk_action', propertyIds: selectedPropIds, bulkType: 'archive' },
                        'Archived selected properties.'
                      );
                      setSelectedPropIds([]);
                    }}
                    className="rounded bg-gray-800 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Archive Selected
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Property Approval Queue Cards (Section 8) OR Inventory Table (Section 7) */}
          {mode === 'property-approvals' ? (
            properties.length === 0 ? (
              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-10 text-center text-xs text-[#6B5E48]">
                {loading
                  ? 'Checking property approval queue…'
                  : 'All submitted seller property listings have been reviewed.'}
              </div>
            ) : (
              <div className="space-y-4">
                {properties.map((p) => (
                  <article
                    key={p.id}
                    className="rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <img
                          src={p.images[0] || '/images/properties/plot-corner.jpg'}
                          alt={p.name}
                          className="h-20 w-28 rounded-xl border border-[#E6DEC8] object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-[#1C1710]">{p.name}</h3>
                            <span className="rounded bg-[#F5EFE0] px-2 py-0.5 text-[11px] font-bold text-[#926C15]">
                              {p.category}
                            </span>
                            {p.duplicateFlag && (
                              <span className="rounded bg-red-100 px-2 py-0.5 text-[10.5px] font-bold text-red-800">
                                Possible Duplicate Listing
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#4F4535]">
                            {p.locality}, {p.district} · Seller: <strong>{p.sellerName}</strong> ({p.sellerEmail})
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#1C1710]">
                            ₹{p.price.toLocaleString('en-IN')} (₹{p.pricePerSqFt.toLocaleString('en-IN')}/sq.ft) ·{' '}
                            {p.plotAreaSqFt.toLocaleString('en-IN')} sq.ft · {p.plotDimensions} · {p.facing} Facing ·{' '}
                            {p.roadWidthFt} ft Road
                          </p>
                        </div>
                      </div>

                      <div className="text-right text-xs text-[#6B5E48]">
                        <div>Authority: <strong>{p.approvalAuthority}</strong></div>
                        <div>RERA: <strong>{p.reraRegistered ? p.reraNumber || 'Registered' : 'Not Registered'}</strong></div>
                        <div>Submitted: {new Date(p.listingDate).toLocaleDateString('en-IN')}</div>
                      </div>
                    </div>

                    <p className="rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3 text-xs text-[#4F4535]">
                      {p.description}
                    </p>

                    {p.pricingAlert && (
                      <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        <AlertTriangle size={14} /> {p.pricingAlert}
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end">
                      <label className="block text-xs font-semibold text-[#1C1710]">
                        Verification Review Notes / Required Modifications
                        <input
                          value={reviewNotesDraft[p.id] ?? p.reviewNotes ?? ''}
                          onChange={(e) =>
                            setReviewNotesDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          placeholder="Record permit/EC/RERA check remarks or rejection reason…"
                          className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2 text-xs"
                        />
                      </label>

                      {canApproveProps && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void postPropertyAction(
                                {
                                  action: 'save_review_notes',
                                  propertyId: p.id,
                                  reviewNotes: reviewNotesDraft[p.id] ?? '',
                                },
                                'Saved review notes.'
                              )
                            }
                            className="rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-xs font-semibold text-[#4F4535]"
                          >
                            Save Review Notes
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void postPropertyAction(
                                {
                                  action: 'request_changes',
                                  propertyId: p.id,
                                  reason:
                                    reviewNotesDraft[p.id] ||
                                    'Please clarify survey/EC details and re-submit.',
                                },
                                `Requested changes for ${p.name} and notified seller.`
                              )
                            }
                            className="rounded-xl border border-[#926C15] bg-[#F5EFE0] px-3 py-2 text-xs font-semibold text-[#1C1710]"
                          >
                            Request Changes
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              const r = (reviewNotesDraft[p.id] || '').trim();
                              if (!r) {
                                notify('Enter a rejection reason in the Review Notes box first.');
                                return;
                              }
                              void postPropertyAction(
                                { action: 'reject', propertyId: p.id, reason: r },
                                `Rejected ${p.name} and notified seller.`
                              );
                            }}
                            className="rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white"
                          >
                            Reject Listing
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void postPropertyAction(
                                {
                                  action: 'approve_publish',
                                  propertyId: p.id,
                                  reviewNotes: reviewNotesDraft[p.id] || 'Verified & approved for publication',
                                },
                                `Approved & published ${p.name} to RealHouz Discover!`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white hover:bg-[#76550F]"
                          >
                            <Check size={14} /> Approve &amp; Publish
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#E6DEC8] bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DEC8] bg-[#F5EFE0] text-[11px] font-bold uppercase tracking-wider text-[#5C4A26]">
                  <tr>
                    <th className="p-3">
                      <input
                        type="checkbox"
                        checked={properties.length > 0 && selectedPropIds.length === properties.length}
                        onChange={(e) =>
                          setSelectedPropIds(e.target.checked ? properties.map((p) => p.id) : [])
                        }
                        className="accent-[#926C15]"
                      />
                    </th>
                    <th className="p-3">Property &amp; Origin</th>
                    <th className="p-3">Dynamic Specifications</th>
                    <th className="p-3">Pricing</th>
                    <th className="p-3">Approvals &amp; Status</th>
                    <th className="p-3">Metrics</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DEC8]/70">
                  {properties.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FBF8F1]">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedPropIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedPropIds((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                            )
                          }
                          className="accent-[#926C15]"
                        />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={p.images[0] || '/images/properties/plot-corner.jpg'}
                            alt={p.name}
                            className="h-11 w-14 rounded-lg border border-[#E6DEC8] object-cover shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-[#1C1710]">
                              <span>{p.name}</span>
                              {p.featured && <Star size={12} className="fill-[#DBB42C] text-[#926C15]" />}
                            </div>
                            <div className="text-[11px] text-[#6B5E48]">
                              {p.locality}, {p.district} · {p.category}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <span
                                className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                                  p.sample
                                    ? 'bg-gray-100 text-gray-700'
                                    : 'bg-[#16120B] text-[#FAD643]'
                                }`}
                              >
                                {p.sample ? 'Sample Demo' : 'Genuine Listing'}
                              </span>
                              {p.duplicateFlag && (
                                <span className="rounded bg-red-100 px-1.5 text-[10px] font-bold text-red-800">
                                  Duplicate
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-[11px] text-[#4F4535]">
                        {p.kind === 'plot' ? (
                          <>
                            <div>Plot: <strong>{p.plotAreaSqFt.toLocaleString('en-IN')} sq.ft</strong> ({p.plotDimensions})</div>
                            <div>{p.facing} Facing · {p.roadWidthFt} ft Road</div>
                          </>
                        ) : (
                          <>
                            <div>
                              {p.bedrooms ? `${p.bedrooms} BHK · ` : ''}
                              {p.bathrooms ? `${p.bathrooms} Bath · ` : ''}
                              {p.floors ? `${p.floors} Flr` : ''}
                            </div>
                            <div>Built-up: <strong>{(p.builtUpAreaSqFt || p.plotAreaSqFt).toLocaleString('en-IN')} sq.ft</strong> · {p.facing}</div>
                          </>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-[#1C1710]">
                          ₹{p.price.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-[#6B5E48]">
                          ₹{p.pricePerSqFt.toLocaleString('en-IN')} / sq.ft · {p.purpose}
                        </div>
                        {p.pricingAlert && (
                          <div className="text-[10px] font-semibold text-amber-800">⚠ Check Rate</div>
                        )}
                      </td>
                      <td className="p-3 text-[11px]">
                        <div className="flex flex-wrap gap-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              p.publicationStatus === 'Published'
                                ? 'bg-emerald-100 text-emerald-900'
                                : p.publicationStatus === 'Pending Review'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-gray-200 text-gray-800'
                            }`}
                          >
                            {p.publicationStatus}
                          </span>
                          <span className="rounded-full bg-[#F5EFE0] px-2 py-0.5 text-[10px] font-bold text-[#926C15]">
                            {p.availabilityStatus}
                          </span>
                        </div>
                        <div className="mt-1 text-[#6B5E48]">
                          {p.approvalAuthority} · {p.verificationStatus}
                        </div>
                      </td>
                      <td className="p-3 text-[11px] text-[#4F4535]">
                        <div>Views: {p.viewsCount}</div>
                        <div>Visits: {p.enquiriesCount} · Saved: {p.shortlistedCount}</div>
                      </td>
                      <td className="p-3 text-right">
                        {canManageProps && (
                          <div className="inline-flex flex-wrap justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setPropModal(p)}
                              className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-2 py-1 text-[11px] font-semibold text-[#1C1710] hover:border-[#926C15]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void postPropertyAction(
                                  {
                                    action: 'update',
                                    propertyId: p.id,
                                    payload: { featured: !p.featured },
                                  },
                                  p.featured ? 'Removed featured badge.' : 'Marked as Featured!'
                                )
                              }
                              className="rounded-lg border border-[#E6DEC8] bg-white px-2 py-1 text-[11px] font-semibold text-[#926C15]"
                            >
                              {p.featured ? 'Unfeature' : 'Feature'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void postPropertyAction(
                                  {
                                    action: 'update',
                                    propertyId: p.id,
                                    payload: {
                                      publicationStatus:
                                        p.publicationStatus === 'Published' ? 'Unpublished' : 'Published',
                                    },
                                  },
                                  p.publicationStatus === 'Published'
                                    ? 'Unpublished property from Discover.'
                                    : 'Published property to Discover.'
                                )
                              }
                              className="rounded-lg bg-[#16120B] px-2.5 py-1 text-[11px] font-semibold text-[#FAD643]"
                            >
                              {p.publicationStatus === 'Published' ? 'Unpublish' : 'Publish'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex items-center justify-between border-t border-[#E6DEC8] px-4 py-3 text-xs text-[#6B5E48]">
                <span>
                  Page {page} of {Math.max(1, Math.ceil(totalProps / 15))} ({totalProps} listings)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-[#E6DEC8] px-3 py-1 font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page * 15 >= totalProps}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-[#E6DEC8] px-3 py-1 font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          SECTION 9: CENTRALIZED DOCUMENT VERIFICATION MANAGEMENT
      ===================================================================== */}
      {mode === 'documents' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
                Centralized Compliance Vault
              </span>
              <h1 className="mt-1 text-2xl font-bold text-[#1C1710]">
                Document Verification Management ({docCounts.total ?? 0})
              </h1>
              <p className="text-xs text-[#6B5E48]">
                Assistive OCR extraction, SHA-256 duplicate detection, identity consistency checks, expiry tracking, and 5-point verification checklist. Assistive analysis guides administrators and never auto-certifies legal title.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadDocuments()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh Vault
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-4">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Pending', 'Under Review', 'Verified', 'Rejected', 'Expired', 'Missing', 'Resubmitted'].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDocStatusTab(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      docStatusTab === st
                        ? 'bg-[#926C15] text-white'
                        : 'border border-[#E6DEC8] bg-[#FBF8F1] text-[#4F4535]'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
            <input
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Search owner, document type, masked ID…"
              className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5 text-xs"
            />
          </div>

          {documents.length === 0 ? (
            <div className="rounded-2xl border border-[#E6DEC8] bg-white p-10 text-center text-xs text-[#6B5E48]">
              {loading
                ? 'Scanning private verification vault…'
                : 'No verification documents found in this status queue.'}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {documents.map((doc) => (
                <article
                  key={doc.id}
                  className="rounded-2xl border border-[#E6DEC8] bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-[#F5EFE0] px-2 py-0.5 text-[10px] font-bold uppercase text-[#926C15]">
                        {doc.ownerType} · {doc.maskedIdentifier}
                      </span>
                      <h3 className="mt-1 text-sm font-bold text-[#1C1710]">
                        {doc.label} — {doc.ownerName}
                      </h3>
                      <div className="text-[11px] text-[#6B5E48]">
                        {doc.originalName} · Completeness: <strong>{doc.completenessScore}%</strong>
                        {doc.expiresAt ? ` · Expires: ${doc.expiresAt}` : ''}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        doc.status === 'Verified'
                          ? 'bg-emerald-100 text-emerald-900'
                          : doc.status === 'Rejected' || doc.status === 'Expired'
                            ? 'bg-red-100 text-red-900'
                            : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {doc.status === 'Verified' ? '✓ Verified Badge Active' : doc.status}
                    </span>
                  </div>

                  {/* Assistive OCR & Consistency Output */}
                  <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-2.5 text-[11px] font-mono text-[#4F4535]">
                    {doc.ocrExtractedText}
                  </div>

                  {doc.suspiciousIndicators.length > 0 && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] text-red-900">
                      <strong>Anomaly Flag:</strong> {doc.suspiciousIndicators.join(' · ')}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveDoc(doc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#926C15] bg-[#F5EFE0] px-3 py-1.5 text-xs font-semibold text-[#1C1710]"
                    >
                      <FileCheck2 size={13} className="text-[#926C15]" />
                      Checklist &amp; History ({doc.history.length})
                    </button>

                    {canVerifyDocs && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void postDocumentAction(
                              { action: 'send_expiry_reminder', docId: doc.id },
                              `Sent renewal reminder to ${doc.ownerName}.`
                            )
                          }
                          className="rounded-lg border border-[#E6DEC8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#926C15]"
                        >
                          Expiry Reminder
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void postDocumentAction(
                              { docId: doc.id, status: 'Verified' },
                              `Verified ${doc.label}.`
                            )
                          }
                          className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void postDocumentAction(
                              { docId: doc.id, status: 'Rejected' },
                              `Rejected ${doc.label}.`
                            )
                          }
                          className="rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* ADD / EDIT PROPERTY MODAL */}
      {propModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6DEC8] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6DEC8] pb-3">
              <h3 className="text-lg font-bold text-[#1C1710]">
                {propModal.id ? `Edit Property: ${propModal.name}` : 'Add New Property Listing'}
              </h3>
              <button type="button" onClick={() => setPropModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <label className="font-semibold sm:col-span-2">
                Property Name
                <input
                  value={propModal.name || ''}
                  onChange={(e) => setPropModal({ ...propModal, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                />
              </label>
              <label className="font-semibold">
                Category
                <select
                  value={propModal.category || 'Residential Plot'}
                  onChange={(e) => {
                    const cat = e.target.value as ExtendedPropertyCategory;
                    const kind =
                      cat.includes('Plot') || cat === 'Agricultural Land'
                        ? 'plot'
                        : cat === 'Villa' || cat === 'Independent House'
                          ? 'villa'
                          : cat === 'Apartment'
                            ? 'apartment'
                            : cat === 'Office Space'
                              ? 'office'
                              : 'shop';
                    setPropModal({
                      ...propModal,
                      category: cat,
                      kind,
                      purpose: cat === 'Rental Property' ? 'Rent' : propModal.purpose || 'Buy',
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="font-semibold">
                Purpose
                <select
                  value={propModal.purpose || 'Buy'}
                  onChange={(e) => setPropModal({ ...propModal, purpose: e.target.value as 'Buy' | 'Rent' })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                >
                  <option value="Buy">Buy</option>
                  <option value="Rent">Rent</option>
                </select>
              </label>
              <label className="font-semibold">
                Locality
                <input
                  value={propModal.locality || ''}
                  onChange={(e) => setPropModal({ ...propModal, locality: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                />
              </label>
              <label className="font-semibold">
                District
                <input
                  value={propModal.district || ''}
                  onChange={(e) => setPropModal({ ...propModal, district: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                />
              </label>
              <label className="font-semibold">
                Price (INR)
                <input
                  type="number"
                  value={propModal.price ?? 0}
                  onChange={(e) => setPropModal({ ...propModal, price: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                />
              </label>
              <label className="font-semibold">
                Plot / Carpet Area (sq.ft)
                <input
                  type="number"
                  value={propModal.plotAreaSqFt ?? 2000}
                  onChange={(e) => setPropModal({ ...propModal, plotAreaSqFt: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                />
              </label>
              <label className="font-semibold">
                Availability Status
                <select
                  value={propModal.availabilityStatus || 'Available'}
                  onChange={(e) =>
                    setPropModal({ ...propModal, availabilityStatus: e.target.value as any })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                >
                  {['Available', 'Reserved', 'Sold', 'Rented'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="font-semibold">
                Approval Authority
                <select
                  value={propModal.approvalAuthority || 'HMDA'}
                  onChange={(e) => setPropModal({ ...propModal, approvalAuthority: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                >
                  {['HMDA', 'GHMC', 'DTCP', 'Other'].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label className="font-semibold sm:col-span-2">
                Image URL
                <input
                  value={propModal.images?.[0] || '/images/properties/plot-corner.jpg'}
                  onChange={(e) => setPropModal({ ...propModal, images: [e.target.value] })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-2"
                />
              </label>
              <label className="font-semibold sm:col-span-2">
                Description
                <textarea
                  rows={3}
                  value={propModal.description || ''}
                  onChange={(e) => setPropModal({ ...propModal, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] p-2.5"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPropModal(null)}
                className="rounded-lg border border-[#E6DEC8] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (propModal.id) {
                    await postPropertyAction(
                      { action: 'update', propertyId: propModal.id, payload: propModal },
                      `Updated ${propModal.name}. Synchronized across Discover & Buy pages!`
                    );
                  } else {
                    await postPropertyAction(
                      { action: 'create', payload: propModal },
                      `Created ${propModal.name} and published to Discover!`
                    );
                  }
                  setPropModal(null);
                }}
                className="rounded-lg bg-[#926C15] px-5 py-2 text-xs font-semibold text-white"
              >
                {propModal.id ? 'Save & Sync Property' : 'Create & Publish Listing'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT CHECKLIST & AUDIT MODAL */}
      {activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E6DEC8] bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-[#E6DEC8] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#926C15]">
                  5-Point Verification Checklist
                </span>
                <h3 className="text-base font-bold text-[#1C1710]">
                  {activeDoc.label} · {activeDoc.ownerName}
                </h3>
              </div>
              <button type="button" onClick={() => setActiveDoc(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 rounded-xl border border-[#E6DEC8] bg-[#FBF8F1] p-3">
              {(
                [
                  ['legible', 'Document scan is legible and complete'],
                  ['nameMatchesAccount', 'Holder name matches registered account identity'],
                  ['authoritySealPresent', 'Issuing authority signature / seal visible'],
                  ['withinValidityPeriod', 'Within valid date range / non-expired'],
                  ['noTamperingDetected', 'No visual or metadata tampering indicators'],
                ] as const
              ).map(([ck, label]) => (
                <label key={ck} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeDoc.checklist[ck])}
                    onChange={(e) =>
                      setActiveDoc({
                        ...activeDoc,
                        checklist: { ...activeDoc.checklist, [ck]: e.target.checked },
                      })
                    }
                    className="accent-[#926C15]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="font-semibold">
                Document Expiry Date (Optional)
                <input
                  type="date"
                  value={activeDoc.expiresAt || ''}
                  onChange={(e) => setActiveDoc({ ...activeDoc, expiresAt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5"
                />
              </label>
              <label className="font-semibold">
                Verification Status
                <select
                  value={activeDoc.status}
                  onChange={(e) => setActiveDoc({ ...activeDoc, status: e.target.value as any })}
                  className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] px-3 py-1.5"
                >
                  {['Pending', 'Under Review', 'Verified', 'Rejected', 'Expired', 'Missing', 'Resubmitted'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>

            <label className="block font-semibold">
              Internal Admin Notes
              <textarea
                rows={2}
                value={activeDoc.internalNotes}
                onChange={(e) => setActiveDoc({ ...activeDoc, internalNotes: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] p-2"
              />
            </label>

            <div>
              <div className="font-bold text-[#1C1710] mb-1">Verification History</div>
              {activeDoc.history.map((h, i) => (
                <div key={i} className="py-1 border-b border-[#E6DEC8]/60 text-[11px] text-[#4F4535]">
                  <strong>{h.action}</strong> by {h.actor} ({new Date(h.timestamp).toLocaleString('en-IN')})
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="rounded-lg border border-[#E6DEC8] px-4 py-2 font-semibold"
              >
                Close
              </button>
              {canVerifyDocs && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await postDocumentAction(
                      {
                        docId: activeDoc.id,
                        status: activeDoc.status,
                        expiresAt: activeDoc.expiresAt,
                        checklist: activeDoc.checklist,
                        internalNotes: activeDoc.internalNotes,
                      },
                      'Saved document verification record.'
                    );
                    setActiveDoc(null);
                  }}
                  className="rounded-lg bg-[#926C15] px-4 py-2 font-semibold text-white"
                >
                  Save Verification
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
