import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyDiscoverFilters, normalizeBaseListing } from '../src/lib/discover-engine';
import {
  ALL_DISCOVER_SAMPLES,
  SAMPLE_DISCOVER_PLOTS,
  SAMPLE_DISCOVER_VILLAS,
} from '../src/lib/discover-samples';
import { queryDiscoverProperties } from '../src/lib/discover-server';
import {
  DEFAULT_DISCOVER_FILTERS,
  clearIncompatibleFilters,
  type DiscoverFilters,
  validateBudgetBounds,
} from '../src/lib/discover-types';

const makeFilters = (patch: Partial<DiscoverFilters> = {}): DiscoverFilters => ({
  ...DEFAULT_DISCOVER_FILTERS,
  ...patch,
});

const NORMALIZED_SAMPLES = ALL_DISCOVER_SAMPLES.map((s) => normalizeBaseListing(s));

describe('Discover Sample Dataset & Schema Integrity', () => {
  it('provides at least 30 sample plots and 30 sample villas across all 16 Telangana locations', () => {
    expect(SAMPLE_DISCOVER_PLOTS.length).toBeGreaterThanOrEqual(30);
    expect(SAMPLE_DISCOVER_VILLAS.length).toBeGreaterThanOrEqual(30);

    const requiredLocations = [
      'Kokapet',
      'Gachibowli',
      'Financial District',
      'Jubilee Hills',
      'Banjara Hills',
      'Kondapur',
      'Tellapur',
      'Mokila',
      'Shankarpally',
      'Shamshabad',
      'Adibatla',
      'Kompally',
      'Medchal',
      'Patancheru',
      'Warangal',
      'Yadadri',
    ];

    const covered = new Set(NORMALIZED_SAMPLES.map((p) => p.locality));
    for (const loc of requiredLocations) {
      expect(covered.has(loc)).toBe(true);
    }
  });

  it('maintains mathematically consistent plot dimensions, area, and price per sq ft', () => {
    for (const plot of SAMPLE_DISCOVER_PLOTS) {
      expect(plot.area).toBe(plot.width * plot.depth);
      expect(plot.price).toBe(plot.area * plot.pricePerSqFt);
      expect(plot.sample).toBe(true);
    }
  });

  it('uses distinct verified image files on disk for every sample plot and villa', () => {
    const plotImages = SAMPLE_DISCOVER_PLOTS.map((p) => p.image);
    const villaImages = SAMPLE_DISCOVER_VILLAS.map((v) => v.image);
    expect(new Set(plotImages).size).toBe(SAMPLE_DISCOVER_PLOTS.length);
    expect(new Set(villaImages).size).toBe(SAMPLE_DISCOVER_VILLAS.length);

    for (const imgPath of [...plotImages, ...villaImages]) {
      const diskPath = path.join(process.cwd(), 'public', imgPath.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(fs.statSync(diskPath).size).toBeGreaterThan(15000);
    }
  });
});

describe('Discover Filter Test Cases 1-10', () => {
  it('Test Case 1: Plot Budget Filter (₹20L to ₹50L inclusive boundaries)', () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({ type: 'plot', minBudget: '2000000', maxBudget: '5000000' })
    );
    expect(items.length).toBeGreaterThanOrEqual(8);
    expect(items.some((p) => p.price === 2000000)).toBe(true);
    expect(items.some((p) => p.price === 5000000)).toBe(true);
    for (const p of items) {
      expect(p.kind).toBe('plot');
      expect(p.price).toBeGreaterThanOrEqual(2000000);
      expect(p.price).toBeLessThanOrEqual(5000000);
    }
  });

  it('Test Case 2: Plot Specifications Filter (East + HMDA + 40 ft road + Corner = Yes)', () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        type: 'plot',
        facing: ['East'],
        approvalType: ['HMDA'],
        roadWidth: '40',
        cornerPlot: 'Yes',
      })
    );
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const p of items) {
      expect(p.kind).toBe('plot');
      expect(p.facing).toBe('East');
      expect(p.approvalAuthority).toBe('HMDA');
      expect(p.roadWidthFt).toBeGreaterThanOrEqual(40);
      expect(p.cornerPlot).toBe(true);
    }
  });

  it('Test Case 3: Villa Specifications Filter (4 BHK+, 4+ bath, 3+ floors, Garden, Pool, 2+ cars, Fully furnished)', () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        type: 'villa',
        beds: '4',
        bathrooms: '4',
        floors: '3',
        privateGarden: 'Yes',
        privatePool: 'Yes',
        parkingCapacity: '2',
        furnishing: ['Fully furnished'],
      })
    );
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.some((v) => v.bedrooms === 4)).toBe(true);
    for (const v of items) {
      expect(v.kind).toBe('villa');
      expect(v.bedrooms).toBeGreaterThanOrEqual(4);
      expect(v.bathrooms).toBeGreaterThanOrEqual(4);
      expect(v.floors).toBeGreaterThanOrEqual(3);
      expect(v.privateGarden).toBe(true);
      expect(v.privatePool).toBe(true);
      expect(v.parkingCapacity).toBeGreaterThanOrEqual(2);
      expect(v.furnishing).toBe('Fully furnished');
    }
  });

  it('Test Case 4: Location and Budget Filter (Kokapet + Villa + <= ₹2 Cr + Ready to move)', () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        query: 'Kokapet',
        type: 'villa',
        maxBudget: '20000000',
        constructionStatus: ['Ready to move'],
      })
    );
    expect(items.length).toBe(2);
    for (const v of items) {
      expect(v.locality).toBe('Kokapet');
      expect(v.kind).toBe('villa');
      expect(v.price).toBeLessThanOrEqual(20000000);
      expect(v.construction).toBe('Ready to move');
    }
  });

  it('Test Case 5: Legal and Verification Filter & Production Seller Approval Isolation', async () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        verifiedSeller: 'Yes',
        buildingPermitStatus: ['Verified'],
        encumbranceStatus: ['Verified'],
      })
    );
    expect(items.length).toBeGreaterThan(10);
    for (const p of items) {
      expect(p.verifiedSeller).toBe(true);
      expect(p.buildingPermitStatus).toBe('Verified');
      expect(p.encumbranceStatus).toBe('Verified');
      expect(p.verifiedSellerSource).toBe('sample-demo');
    }

    // Verify genuine non-sample listing cannot spoof verifiedSeller without admin approval
    const unapprovedProd = normalizeBaseListing(
      {
        id: 'prod-unapproved-1',
        name: 'Unapproved Seller Plot',
        locality: 'Kokapet',
        district: 'Rangareddy',
        kind: 'plot',
        status: 'Available',
        price: 4500000,
        area: 1800,
        width: 30,
        depth: 60,
        facing: 'East',
        image: '/images/discover/plot-01.jpg',
        description: 'Live unapproved seller listing.',
        sample: false,
        sellerEmail: 'unapproved@example.com',
        verifiedSeller: true, // Spoofed flag should be ignored on non-sample!
        buildingPermitStatus: 'Pending',
        encumbranceStatus: 'Verified',
      },
      new Set(['approved-only@example.com'])
    );
    expect(unapprovedProd.verifiedSeller).toBe(false);
    expect(unapprovedProd.verifiedSellerSource).toBe('unverified');

    const approvedProd = normalizeBaseListing(
      {
        id: 'prod-approved-1',
        name: 'Admin Approved Plot',
        locality: 'Kokapet',
        district: 'Rangareddy',
        kind: 'plot',
        status: 'Available',
        price: 4500000,
        area: 1800,
        width: 30,
        depth: 60,
        facing: 'East',
        image: '/images/discover/plot-02.jpg',
        description: 'Live approved seller with pending documents.',
        sample: false,
        sellerEmail: 'approved-only@example.com',
        buildingPermitStatus: 'Pending',
        encumbranceStatus: 'Unknown',
      },
      new Set(['approved-only@example.com'])
    );
    expect(approvedProd.verifiedSeller).toBe(true);
    expect(approvedProd.verifiedSellerSource).toBe('admin-approved');
    // Document verification remains independent of seller approval!
    expect(approvedProd.buildingPermitStatus).toBe('Pending');
    expect(approvedProd.encumbranceStatus).toBe('Unknown');

    const res = await queryDiscoverProperties({ type: 'plot' });
    expect(res.ok).toBe(true);
  });

  it('Test Case 6: AI Smart Filter (Plot + Low Flood Risk + Future Expansion Yes + Suitable Feasibility)', () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        type: 'plot',
        floodRisk: ['Low'],
        futureExpansion: 'Yes',
        constructionFeasibility: ['Suitable'],
      })
    );
    expect(items.length).toBeGreaterThanOrEqual(10);
    for (const p of items) {
      expect(p.kind).toBe('plot');
      expect(p.floodRisk).toBe('Low');
      expect(p.futureExpansion).toBe('Yes');
      expect(p.constructionFeasibility).toBe('Suitable');
    }
  });

  it('Test Case 7: Dynamic Property-Type Switching clears incompatible filter selections', () => {
    const plotSelected = makeFilters({
      type: 'plot',
      plotDimensions: '40 × 50 ft',
      cornerPlot: 'Yes',
      landUse: ['Residential'],
      constructionFeasibility: ['Suitable'],
      facing: ['East'],
    });
    const switchedToVilla = clearIncompatibleFilters(plotSelected, 'villa');
    expect(switchedToVilla.type).toBe('villa');
    expect(switchedToVilla.plotDimensions).toBe('');
    expect(switchedToVilla.cornerPlot).toBe('All');
    expect(switchedToVilla.landUse).toEqual([]);
    expect(switchedToVilla.constructionFeasibility).toEqual([]);
    expect(switchedToVilla.facing).toEqual(['East']); // Shared spec preserved!

    const villaSelected = makeFilters({
      type: 'villa',
      beds: '4',
      privateGarden: 'Yes',
      privatePool: 'Yes',
      furnishing: ['Fully furnished'],
    });
    const switchedToPlot = clearIncompatibleFilters(villaSelected, 'plot');
    expect(switchedToPlot.beds).toBe('');
    expect(switchedToPlot.privateGarden).toBe('All');
    expect(switchedToPlot.privatePool).toBe('All');
    expect(switchedToPlot.furnishing).toEqual([]);
  });

  it('Test Case 8 & 9: Impossible combinations return 0 matches cleanly; invalid ranges fail validation', async () => {
    const { items } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        type: 'plot',
        query: 'Kokapet',
        maxBudget: '100000',
      })
    );
    expect(items).toEqual([]);

    const bounds = validateBudgetBounds('5000000', '2000000');
    expect(bounds.valid).toBe(false);

    const apiRes = await queryDiscoverProperties({ minBudget: '5000000', maxBudget: '2000000' });
    expect(apiRes.ok).toBe(false);
    expect(apiRes.status).toBe(400);
  });

  it('Separates Buy sale prices from Rent monthly prices and handles OR within categories & Unknown values', () => {
    // Filtering <= ₹50 L with purpose = All must NOT pull ₹32,000/mo Rent apartments!
    const { items: buyScopeItems, budgetScopeNote } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({ maxBudget: '5000000' })
    );
    expect(budgetScopeNote).toContain('Buy listings');
    expect(buyScopeItems.every((p) => p.purpose === 'Buy')).toBe(true);

    // Filtering Rent purpose only returns rentals within monthly budget
    const { items: rentItems } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({ purpose: 'Rent', maxBudget: '100000' })
    );
    expect(rentItems.length).toBeGreaterThanOrEqual(4);
    expect(rentItems.every((p) => p.purpose === 'Rent' && p.price <= 100000)).toBe(true);

    // OR logic within same array category (East OR North-East)
    const { items: facingItems } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({ facing: ['East', 'North-East'] })
    );
    expect(facingItems.some((p) => p.facing === 'East')).toBe(true);
    expect(facingItems.some((p) => p.facing === 'North-East')).toBe(true);
    expect(facingItems.every((p) => p.facing === 'East' || p.facing === 'North-East')).toBe(true);

    // Unknown environmental & legal attributes match accurately
    const { items: unknownItems } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        floodRisk: ['Unknown'],
        buildingPermitStatus: ['Unknown'],
      })
    );
    expect(unknownItems.length).toBeGreaterThanOrEqual(1);
    expect(
      unknownItems.every((p) => p.floodRisk === 'Unknown' && p.buildingPermitStatus === 'Unknown')
    ).toBe(true);

    // Additional specs & office filters
    const { items: officeItems } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        type: 'office',
        minSeatingCapacity: '20',
        meetingRoomAvailable: 'Yes',
        internetAvailable: 'Yes',
        access24x7: 'Yes',
      })
    );
    expect(officeItems.length).toBe(1);
    expect(officeItems[0].id).toBe('sample-fin-office');

    // Environmental + AI smart fields
    const { items: smartVillaItems } = applyDiscoverFilters(
      NORMALIZED_SAMPLES,
      makeFilters({
        type: 'villa',
        vastuPreference: 'Yes',
        maxWorkplaceDistance: '10',
        maxMetroDistance: '5',
        nearbySchools: true,
        nearbyHospitals: true,
        nearbyMalls: true,
        minRentalIncome: '80000',
        minAiMatchScore: '75',
      })
    );
    expect(smartVillaItems.length).toBeGreaterThanOrEqual(2);
    expect(smartVillaItems.every((v) => (v.aiMatchScore ?? 0) >= 75)).toBe(true);
  });
});
