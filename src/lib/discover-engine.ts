import { listings, type Listing } from './data';
import {
  type DiscoverFilters,
  type DiscoverProperty,
  type FacingDirection,
  type PropertyKind,
  validateBudgetBounds,
} from './discover-types';

const TELANGANA_COORDS: Record<string, { lat: number; lng: number }> = {
  Kokapet: { lat: 17.3924, lng: 78.3292 },
  Gachibowli: { lat: 17.4401, lng: 78.3489 },
  'Financial District': { lat: 17.4193, lng: 78.3429 },
  'Jubilee Hills': { lat: 17.4326, lng: 78.4071 },
  'Banjara Hills': { lat: 17.4156, lng: 78.4347 },
  Kondapur: { lat: 17.4622, lng: 78.3568 },
  Tellapur: { lat: 17.4728, lng: 78.2886 },
  Mokila: { lat: 17.4316, lng: 78.2036 },
  Shankarpally: { lat: 17.4567, lng: 78.1337 },
  Shamshabad: { lat: 17.2544, lng: 78.3991 },
  Adibatla: { lat: 17.2248, lng: 78.5284 },
  Kompally: { lat: 17.5403, lng: 78.4852 },
  Medchal: { lat: 17.6297, lng: 78.4814 },
  Patancheru: { lat: 17.5287, lng: 78.2667 },
  Warangal: { lat: 17.9689, lng: 79.5941 },
  Yadadri: { lat: 17.5882, lng: 78.9442 },
  Nanakramguda: { lat: 17.4178, lng: 78.3471 },
  Begumpet: { lat: 17.4447, lng: 78.4664 },
  Karimnagar: { lat: 18.4386, lng: 79.1288 },
  Kukatpally: { lat: 17.4948, lng: 78.3996 },
};

export function coordsForLocality(locality: string): { lat: number; lng: number } {
  return TELANGANA_COORDS[locality] ?? { lat: 17.385, lng: 78.4867 };
}

export type DiscoverInputLike = Omit<Partial<DiscoverProperty>, 'kind' | 'facing' | 'construction'> &
  Pick<Listing, 'id' | 'name' | 'locality' | 'district' | 'status' | 'price' | 'area' | 'width' | 'depth' | 'image' | 'description'> & {
    kind: string;
    facing?: string;
    construction?: string;
    sample: boolean;
    demoSellerVerified?: boolean;
  };

export function normalizeBaseListing(
  base: DiscoverInputLike,
  approvedSellerEmails: Set<string> = new Set()
): DiscoverProperty {
  const kind = (base.kind as PropertyKind) || 'plot';
  const purpose = base.purpose ?? 'Buy';
  const area = Math.max(1, Number(base.area) || 1200);
  const price = Math.max(0, Number(base.price) || 0);
  const builtUp = base.builtUpArea && base.builtUpArea > 0 ? base.builtUpArea : area;
  const pricePerSqFt =
    base.pricePerSqFt && base.pricePerSqFt > 0
      ? base.pricePerSqFt
      : purpose === 'Rent'
        ? Math.round(price / builtUp)
        : Math.round(price / builtUp);

  const extraCosts =
    base.estimatedExtraCosts ??
    (purpose === 'Rent'
      ? Number(base.maintenance ?? base.monthlyMaintenance ?? 2500)
      : Math.round(price * 0.065) + Number(base.parking ?? 0));

  const sellerEmail = (base.sellerEmail ?? '').trim().toLowerCase();
  const isLiveApproved = Boolean(!base.sample && sellerEmail && approvedSellerEmails.has(sellerEmail));
  const verifiedSeller = base.sample ? Boolean(base.verifiedSeller) : isLiveApproved;
  const verifiedSellerSource = base.sample
    ? verifiedSeller
      ? 'sample-demo'
      : 'unverified'
    : isLiveApproved
      ? 'admin-approved'
      : 'unverified';

  const facing = (base.facing as FacingDirection) || 'East';
  const approvalAuthority =
    base.approvalAuthority ??
    (base.layoutApprovalStatus?.includes('HMDA')
      ? 'HMDA'
      : base.layoutApprovalStatus?.includes('GHMC')
        ? 'GHMC'
        : base.layoutApprovalStatus?.includes('DTCP')
          ? 'DTCP'
          : base.layoutApprovalStatus
            ? 'Other'
            : 'Unknown');

  const plotDimensionsLabel =
    base.plotDimensionsLabel ??
    (kind === 'plot' && base.width && base.depth ? `${base.width} × ${base.depth} ft` : undefined);

  return {
    ...base,
    kind,
    purpose,
    sample: Boolean(base.sample),
    sampleLabel: base.sample ? base.sampleLabel ?? 'Fictional Sample' : 'Verified Listing',
    facing,
    construction: (base.construction === 'Ready'
      ? 'Ready to move'
      : base.construction ?? (kind === 'plot' ? 'Land / Plot' : 'Ready to move')) as DiscoverProperty['construction'],
    furnishing:
      base.furnishing ??
      (kind === 'plot'
        ? 'Not Applicable'
        : base.furnishingStatus?.toLowerCase().includes('semi')
          ? 'Semi-furnished'
          : base.furnishingStatus?.toLowerCase().includes('fully') ||
              base.furnishingStatus?.toLowerCase().includes('warm')
            ? 'Fully furnished'
            : 'Unfurnished'),
    propertyAge: base.propertyAge ?? (kind === 'plot' ? 'Unknown' : '1-5 years'),
    ownershipType: base.ownershipType ?? 'Freehold',
    listedBy: base.listedBy ?? (base.builder ? 'Builder' : 'Owner'),
    parkingCapacity: base.parkingCapacity ?? (kind === 'plot' ? 0 : 1),
    parkingType: base.parkingType ?? (kind === 'plot' ? 'None' : 'Covered'),
    plotDimensionsLabel,
    commute:
      base.commute ??
      (base.district === 'Hyderabad' ? 14 : base.district === 'Rangareddy' ? 22 : 30),
    distanceWorkplaceKm:
      base.distanceWorkplaceKm ??
      (base.district === 'Hyderabad' ? 8 : base.district === 'Rangareddy' ? 12 : 24),
    distanceMetroKm:
      base.distanceMetroKm ??
      (base.district === 'Hyderabad' ? 2.4 : base.district === 'Rangareddy' ? 6.5 : 18),
    distanceAirportKm:
      base.distanceAirportKm ??
      (base.locality === 'Shamshabad' ? 7 : base.district === 'Hyderabad' ? 29 : 34),
    nearbySchools: base.nearbySchools ?? true,
    nearbyHospitals: base.nearbyHospitals ?? true,
    nearbyMalls: base.nearbyMalls ?? base.district !== 'Warangal',
    publicTransport: base.publicTransport ?? (base.district === 'Hyderabad' ? 'Metro & Bus' : 'Bus'),
    waterSupply: base.waterSupply ?? 'Both',
    approvalAuthority,
    reraRegistered:
      base.reraRegistered ?? Boolean(base.reraStatus && /registered/i.test(base.reraStatus)),
    buildingPermitStatus:
      base.buildingPermitStatus ?? (base.legalDocumentation === 'Verified' ? 'Verified' : 'Unknown'),
    encumbranceStatus:
      base.encumbranceStatus ?? (base.legalDocumentation === 'Verified' ? 'Verified' : 'Unknown'),
    loanAvailable: base.loanAvailable ?? approvalAuthority !== 'Unknown',
    litigationStatus: base.litigationStatus ?? 'No known disputes',
    verifiedSeller,
    verifiedSellerSource,
    vastuCompliant: base.vastuCompliant ?? ['East', 'North', 'North-East'].includes(facing),
    floodRisk: base.floodRisk ?? 'Low',
    noiseLevel: base.noiseLevel ?? 'Low',
    airQuality: base.airQuality ?? 'Good',
    naturalLighting: base.naturalLighting ?? 'High',
    ventilation: base.ventilation ?? 'Excellent',
    futureExpansion: base.futureExpansion ?? (kind === 'apartment' ? 'No' : 'Yes'),
    monthlyMaintenance: base.monthlyMaintenance ?? base.maintenance ?? base.maintenanceCharges ?? 0,
    estimatedRentalIncome:
      base.estimatedRentalIncome ??
      (purpose === 'Rent'
        ? price
        : kind === 'plot'
          ? 0
          : Math.round(price * 0.0032)),
    estimatedExtraCosts: extraCosts,
    totalOwnershipCost: purpose === 'Rent' ? price : price + extraCosts,
    pricePerSqFt,
    constructionFeasibility:
      base.constructionFeasibility ?? (kind === 'plot' ? 'Suitable' : 'Unknown'),
    negotiable: base.negotiable ?? false,
    coordinates: base.coordinates ?? coordsForLocality(base.locality),
    amenities: base.amenities ?? base.highlights ?? ['Access road', 'Boundary survey'],
  };
}

export function computeAiMatchScore(
  item: DiscoverProperty,
  filters: DiscoverFilters
): { score: number; reasons: string[] } {
  let score = 66;
  const reasons: string[] = [];

  if (filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    if (`${item.name} ${item.locality} ${item.district}`.toLowerCase().includes(q)) {
      score += 10;
      reasons.push(`Located in ${item.locality}`);
    }
  }

  const budget = validateBudgetBounds(filters.minBudget, filters.maxBudget);
  if (budget.valid && (budget.min !== undefined || budget.max !== undefined)) {
    const min = budget.min ?? 0;
    const max = budget.max ?? Number.MAX_SAFE_INTEGER;
    if (item.price >= min && item.price <= max) {
      score += 8;
      reasons.push('Within budget');
    }
  }

  if (filters.commute && item.commute <= Number(filters.commute)) {
    score += 6;
    reasons.push('Within preferred commute');
  }

  if (
    filters.amenity.trim() &&
    item.amenities.some((a) => a.toLowerCase().includes(filters.amenity.trim().toLowerCase()))
  ) {
    score += 7;
    reasons.push('Preferred amenity');
  }

  if (item.verifiedSeller) {
    score += 4;
    if (filters.verifiedSeller === 'Yes') reasons.push('Verified seller status');
  }

  if (item.reraRegistered) score += 3;
  if (item.floodRisk === 'Low') score += 3;
  if (item.vastuCompliant) {
    score += 3;
    if (filters.vastuPreference === 'Yes') reasons.push('Vastu aligned');
  }
  if (item.constructionFeasibility === 'Suitable' && item.kind === 'plot') {
    score += 3;
    if (filters.constructionFeasibility.includes('Suitable')) {
      reasons.push('Build feasibility suitable');
    }
  }
  if (item.distanceMetroKm !== undefined && item.distanceMetroKm <= 5) score += 3;
  if (item.status === 'Available') score += 4;
  else if (item.status === 'Sold') score -= 12;

  const clamped = Math.max(38, Math.min(99, score));
  return { score: clamped, reasons };
}

export function applyDiscoverFilters(
  source: DiscoverProperty[],
  filters: DiscoverFilters
): { items: DiscoverProperty[]; budgetScopeNote: string } {
  const budget = validateBudgetBounds(filters.minBudget, filters.maxBudget);
  let budgetScopeNote = '';

  let budgetMode: 'Buy' | 'Rent' | 'Any' = filters.purpose === 'All' ? 'Any' : filters.purpose;
  if (
    budget.valid &&
    (budget.min !== undefined || budget.max !== undefined) &&
    filters.purpose === 'All'
  ) {
    const min = budget.min ?? 0;
    const max = budget.max ?? Number.MAX_SAFE_INTEGER;
    if (filters.type === 'plot' || min >= 250000 || (budget.max !== undefined && max >= 500000)) {
      budgetMode = 'Buy';
      budgetScopeNote = 'Showing Buy listings matching purchase budget (₹) without mixing monthly rents.';
    } else if (budget.max !== undefined && max <= 250000) {
      budgetMode = 'Rent';
      budgetScopeNote = 'Showing Rent listings matching monthly rental budget (₹/month).';
    }
  }

  const matched = source
    .filter((item) => {
      // 1. Basic Filters
      if (filters.query.trim()) {
        const q = filters.query.trim().toLowerCase();
        const hay = `${item.id} ${item.name} ${item.locality} ${item.district} ${item.kind} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filters.purpose !== 'All' && item.purpose !== filters.purpose) return false;
      if (filters.type !== 'All' && item.kind !== filters.type) return false;
      if (filters.status !== 'All' && item.status !== filters.status) return false;

      if (budget.valid && (budget.min !== undefined || budget.max !== undefined)) {
        if (budgetMode === 'Buy' && item.purpose !== 'Buy') return false;
        if (budgetMode === 'Rent' && item.purpose !== 'Rent') return false;
        if (budget.min !== undefined && item.price < budget.min) return false;
        if (budget.max !== undefined && item.price > budget.max) return false;
      }

      if (filters.area.trim() && item.area < Number(filters.area)) return false;

      // 2. Property Specifications (OR within same array category, AND across categories)
      if (filters.facing.length > 0 && !filters.facing.includes(item.facing)) return false;
      if (
        filters.furnishing.length > 0 &&
        (!item.furnishing || !filters.furnishing.includes(item.furnishing as typeof filters.furnishing[number]))
      ) {
        return false;
      }
      if (
        filters.constructionStatus.length > 0 &&
        (!item.construction ||
          !filters.constructionStatus.includes(
            item.construction as typeof filters.constructionStatus[number]
          ))
      ) {
        return false;
      }
      if (
        filters.propertyAge.length > 0 &&
        (!item.propertyAge ||
          !filters.propertyAge.includes(item.propertyAge as typeof filters.propertyAge[number]))
      ) {
        return false;
      }
      if (filters.beds.trim()) {
        const b = Number(filters.beds);
        if ((item.bedrooms ?? 0) < b) return false;
      }
      if (filters.bathrooms.trim()) {
        const bath = Number(filters.bathrooms);
        if ((item.bathrooms ?? 0) < bath) return false;
      }
      if (filters.balconies.trim() !== '') {
        const bal = Number(filters.balconies);
        if (bal === 0 ? (item.balconies ?? 0) !== 0 : (item.balconies ?? 0) < bal) return false;
      }
      if (filters.floors.trim()) {
        const fl = Number(filters.floors);
        if ((item.floors ?? 0) < fl) return false;
      }
      if (
        filters.floorPreference.length > 0 &&
        (!item.floorPreference ||
          !filters.floorPreference.includes(
            item.floorPreference as typeof filters.floorPreference[number]
          ))
      ) {
        return false;
      }
      if (
        filters.ownershipType.length > 0 &&
        !filters.ownershipType.includes(item.ownershipType as typeof filters.ownershipType[number])
      ) {
        return false;
      }
      if (filters.listedBy.length > 0 && !filters.listedBy.includes(item.listedBy)) return false;
      if (
        filters.parkingType.length > 0 &&
        (!item.parkingType ||
          !filters.parkingType.includes(item.parkingType as typeof filters.parkingType[number]))
      ) {
        return false;
      }
      if (filters.parkingCapacity.trim()) {
        if ((item.parkingCapacity ?? 0) < Number(filters.parkingCapacity)) return false;
      }

      // Plot-specific
      if (filters.plotDimensions.trim()) {
        if (!item.plotDimensionsLabel || item.plotDimensionsLabel !== filters.plotDimensions) {
          return false;
        }
      }
      if (filters.roadWidth.trim()) {
        if ((item.roadWidthFt ?? 0) < Number(filters.roadWidth)) return false;
      }
      if (filters.cornerPlot !== 'All') {
        const wantsCorner = filters.cornerPlot === 'Yes';
        if (Boolean(item.cornerPlot) !== wantsCorner) return false;
      }
      if (
        filters.landUse.length > 0 &&
        (!item.landUse || !filters.landUse.includes(item.landUse))
      ) {
        return false;
      }

      // Office / Commercial-specific
      if (filters.minSeatingCapacity.trim()) {
        if ((item.seatingCapacity ?? 0) < Number(filters.minSeatingCapacity)) return false;
      }
      if (filters.meetingRoomAvailable === 'Yes' && !item.meetingRoomAvailable) return false;
      if (filters.internetAvailable === 'Yes' && !item.internetAvailable) return false;
      if (filters.access24x7 === 'Yes' && !item.access24x7) return false;

      // 3. Location & Connectivity
      if (filters.maxWorkplaceDistance.trim()) {
        if ((item.distanceWorkplaceKm ?? 999) > Number(filters.maxWorkplaceDistance)) return false;
      }
      if (filters.maxMetroDistance.trim()) {
        if ((item.distanceMetroKm ?? 999) > Number(filters.maxMetroDistance)) return false;
      }
      if (filters.maxAirportDistance.trim()) {
        if ((item.distanceAirportKm ?? 999) > Number(filters.maxAirportDistance)) return false;
      }
      if (filters.commute.trim()) {
        if (item.commute > Number(filters.commute)) return false;
      }
      if (filters.nearbySchools && !item.nearbySchools) return false;
      if (filters.nearbyHospitals && !item.nearbyHospitals) return false;
      if (filters.nearbyMalls && !item.nearbyMalls) return false;
      if (filters.publicTransport !== 'All' && item.publicTransport !== filters.publicTransport) {
        return false;
      }
      if (
        filters.waterSupply.length > 0 &&
        (!item.waterSupply ||
          !filters.waterSupply.includes(item.waterSupply as typeof filters.waterSupply[number]))
      ) {
        return false;
      }

      // 4. Amenities & Facilities
      if (filters.amenity.trim()) {
        const q = filters.amenity.trim().toLowerCase();
        if (!item.amenities.some((a) => a.toLowerCase().includes(q))) return false;
      }
      if (filters.privateGarden !== 'All') {
        if (Boolean(item.privateGarden) !== (filters.privateGarden === 'Yes')) return false;
      }
      if (filters.privatePool !== 'All') {
        if (Boolean(item.privatePool) !== (filters.privatePool === 'Yes')) return false;
      }
      if (filters.liftAvailable === 'Yes' && !item.liftAvailable) return false;
      if (filters.gatedCommunity === 'Yes' && !item.gatedCommunity) return false;
      if (filters.powerBackup === 'Yes' && !item.powerBackup) return false;

      // 5. Legal & Verification
      if (filters.verifiedSeller === 'Yes' && !item.verifiedSeller) return false;
      if (filters.reraRegistered === 'Registered' && !item.reraRegistered) return false;
      if (
        filters.approvalType.length > 0 &&
        !filters.approvalType.includes(item.approvalAuthority as typeof filters.approvalType[number])
      ) {
        return false;
      }
      if (
        filters.buildingPermitStatus.length > 0 &&
        !filters.buildingPermitStatus.includes(item.buildingPermitStatus)
      ) {
        return false;
      }
      if (
        filters.encumbranceStatus.length > 0 &&
        !filters.encumbranceStatus.includes(item.encumbranceStatus)
      ) {
        return false;
      }
      if (filters.loanAvailability !== 'All') {
        const wantsLoan = filters.loanAvailability === 'Available';
        if (Boolean(item.loanAvailable) !== wantsLoan) return false;
      }
      if (
        filters.litigationStatus.length > 0 &&
        !filters.litigationStatus.includes(item.litigationStatus)
      ) {
        return false;
      }

      // 6. Environmental Factors
      if (filters.floodRisk.length > 0 && !filters.floodRisk.includes(item.floodRisk)) return false;
      if (filters.noiseLevel.length > 0 && !filters.noiseLevel.includes(item.noiseLevel)) return false;
      if (filters.airQuality.length > 0 && !filters.airQuality.includes(item.airQuality)) return false;
      if (
        filters.naturalLighting.length > 0 &&
        !filters.naturalLighting.includes(item.naturalLighting)
      ) {
        return false;
      }
      if (filters.ventilation.length > 0 && !filters.ventilation.includes(item.ventilation)) {
        return false;
      }

      // 7. AI Smart Filters
      if (filters.vastuPreference === 'Yes' && !item.vastuCompliant) return false;
      if (filters.futureExpansion !== 'All' && item.futureExpansion !== filters.futureExpansion) {
        return false;
      }
      if (filters.minMaintenance.trim() && item.monthlyMaintenance < Number(filters.minMaintenance)) {
        return false;
      }
      if (filters.maxMaintenance.trim() && item.monthlyMaintenance > Number(filters.maxMaintenance)) {
        return false;
      }
      if (
        filters.minRentalIncome.trim() &&
        item.estimatedRentalIncome < Number(filters.minRentalIncome)
      ) {
        return false;
      }
      if (
        filters.maxTotalOwnershipCost.trim() &&
        item.totalOwnershipCost > Number(filters.maxTotalOwnershipCost)
      ) {
        return false;
      }
      if (
        filters.constructionFeasibility.length > 0 &&
        !filters.constructionFeasibility.includes(item.constructionFeasibility)
      ) {
        return false;
      }

      return true;
    })
    .map((item) => {
      const ai = computeAiMatchScore(item, filters);
      return {
        ...item,
        aiMatchScore: ai.score,
        matchReasons: ai.reasons,
      };
    })
    .filter((item) => {
      if (filters.minAiMatchScore.trim()) {
        return (item.aiMatchScore ?? 0) >= Number(filters.minAiMatchScore);
      }
      return true;
    });

  // Preserve original relative order when no ranking filter is active,
  // while surfacing stronger AI matches when preferences are entered.
  const hasRankingCriteria = Boolean(
    filters.query.trim() ||
      filters.minBudget.trim() ||
      filters.maxBudget.trim() ||
      filters.commute.trim() ||
      filters.amenity.trim() ||
      filters.minAiMatchScore.trim() ||
      filters.vastuPreference === 'Yes'
  );

  if (hasRankingCriteria) {
    matched.sort((a, b) => (b.aiMatchScore ?? 0) - (a.aiMatchScore ?? 0));
  }

  return { items: matched, budgetScopeNote };
}

export const INITIAL_LEGACY_BASE_IDS = new Set(listings.map((l) => l.id));
