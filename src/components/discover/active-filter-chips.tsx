'use client';

import { X } from 'lucide-react';
import { DEFAULT_DISCOVER_FILTERS, type DiscoverFilters } from '@/lib/discover-types';

type Chip = {
  id: string;
  label: string;
  onRemove: () => void;
};

function formatCurrencyCompact(value: number) {
  if (!Number.isFinite(value)) return String(value);
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1).replace(/\.0$/, '')} L`;
  return `₹${value.toLocaleString('en-IN')}`;
}

export function buildActiveFilterChips(
  filters: DiscoverFilters,
  onPatch: (patch: Partial<DiscoverFilters>) => void
): Chip[] {
  const chips: Chip[] = [];

  if (filters.query.trim()) {
    chips.push({
      id: 'query',
      label: `Search: ${filters.query.trim()}`,
      onRemove: () => onPatch({ query: '' }),
    });
  }
  if (filters.purpose !== 'All') {
    chips.push({
      id: 'purpose',
      label: `Intent: ${filters.purpose}`,
      onRemove: () => onPatch({ purpose: 'All' }),
    });
  }
  if (filters.type !== 'All') {
    chips.push({
      id: 'type',
      label: `Type: ${filters.type}`,
      onRemove: () => onPatch({ type: 'All' }),
    });
  }
  if (filters.status !== 'All') {
    chips.push({
      id: 'status',
      label: `Availability: ${filters.status}`,
      onRemove: () => onPatch({ status: 'All' }),
    });
  }
  if (filters.minBudget.trim()) {
    chips.push({
      id: 'minBudget',
      label: `Min Budget: ${formatCurrencyCompact(Number(filters.minBudget))}`,
      onRemove: () => onPatch({ minBudget: '' }),
    });
  }
  if (filters.maxBudget.trim()) {
    chips.push({
      id: 'maxBudget',
      label: `Max Budget: ${formatCurrencyCompact(Number(filters.maxBudget))}`,
      onRemove: () => onPatch({ maxBudget: '' }),
    });
  }
  if (filters.area.trim()) {
    chips.push({
      id: 'area',
      label: `Min Area: ${Number(filters.area).toLocaleString('en-IN')} sq ft`,
      onRemove: () => onPatch({ area: '' }),
    });
  }

  for (const val of filters.facing) {
    chips.push({
      id: `facing-${val}`,
      label: `Facing: ${val}`,
      onRemove: () => onPatch({ facing: filters.facing.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.furnishing) {
    chips.push({
      id: `furn-${val}`,
      label: val,
      onRemove: () => onPatch({ furnishing: filters.furnishing.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.constructionStatus) {
    chips.push({
      id: `const-${val}`,
      label: val,
      onRemove: () =>
        onPatch({ constructionStatus: filters.constructionStatus.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.propertyAge) {
    chips.push({
      id: `age-${val}`,
      label: `Age: ${val}`,
      onRemove: () => onPatch({ propertyAge: filters.propertyAge.filter((x) => x !== val) }),
    });
  }
  if (filters.beds.trim()) {
    chips.push({
      id: 'beds',
      label: `${filters.beds}+ BHK`,
      onRemove: () => onPatch({ beds: '' }),
    });
  }
  if (filters.bathrooms.trim()) {
    chips.push({
      id: 'bathrooms',
      label: `${filters.bathrooms}+ Bathrooms`,
      onRemove: () => onPatch({ bathrooms: '' }),
    });
  }
  if (filters.balconies.trim() !== '') {
    chips.push({
      id: 'balconies',
      label: filters.balconies === '0' ? 'Balconies: 0' : `${filters.balconies}+ Balconies`,
      onRemove: () => onPatch({ balconies: '' }),
    });
  }
  if (filters.floors.trim()) {
    chips.push({
      id: 'floors',
      label: `${filters.floors}+ Floors`,
      onRemove: () => onPatch({ floors: '' }),
    });
  }
  for (const val of filters.floorPreference) {
    chips.push({
      id: `flpref-${val}`,
      label: val,
      onRemove: () =>
        onPatch({ floorPreference: filters.floorPreference.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.ownershipType) {
    chips.push({
      id: `own-${val}`,
      label: val,
      onRemove: () => onPatch({ ownershipType: filters.ownershipType.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.listedBy) {
    chips.push({
      id: `listed-${val}`,
      label: `Listed by ${val}`,
      onRemove: () => onPatch({ listedBy: filters.listedBy.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.parkingType) {
    chips.push({
      id: `park-${val}`,
      label: `${val} parking`,
      onRemove: () => onPatch({ parkingType: filters.parkingType.filter((x) => x !== val) }),
    });
  }
  if (filters.parkingCapacity.trim()) {
    chips.push({
      id: 'parkingCapacity',
      label: `Parking: ${filters.parkingCapacity}+ car(s)`,
      onRemove: () => onPatch({ parkingCapacity: '' }),
    });
  }
  if (filters.plotDimensions.trim()) {
    chips.push({
      id: 'plotDimensions',
      label: `Plot: ${filters.plotDimensions}`,
      onRemove: () => onPatch({ plotDimensions: '' }),
    });
  }
  if (filters.roadWidth.trim()) {
    chips.push({
      id: 'roadWidth',
      label: `Road ≥ ${filters.roadWidth} ft`,
      onRemove: () => onPatch({ roadWidth: '' }),
    });
  }
  if (filters.cornerPlot !== 'All') {
    chips.push({
      id: 'cornerPlot',
      label: `Corner Plot: ${filters.cornerPlot}`,
      onRemove: () => onPatch({ cornerPlot: 'All' }),
    });
  }
  for (const val of filters.landUse) {
    chips.push({
      id: `land-${val}`,
      label: `Land Use: ${val}`,
      onRemove: () => onPatch({ landUse: filters.landUse.filter((x) => x !== val) }),
    });
  }
  if (filters.minSeatingCapacity.trim()) {
    chips.push({
      id: 'minSeating',
      label: `${filters.minSeatingCapacity}+ Seats`,
      onRemove: () => onPatch({ minSeatingCapacity: '' }),
    });
  }
  if (filters.meetingRoomAvailable === 'Yes') {
    chips.push({
      id: 'meetingRoom',
      label: 'Meeting room',
      onRemove: () => onPatch({ meetingRoomAvailable: 'All' }),
    });
  }
  if (filters.internetAvailable === 'Yes') {
    chips.push({
      id: 'internet',
      label: 'Fiber internet',
      onRemove: () => onPatch({ internetAvailable: 'All' }),
    });
  }
  if (filters.access24x7 === 'Yes') {
    chips.push({
      id: 'access24x7',
      label: '24/7 Access',
      onRemove: () => onPatch({ access24x7: 'All' }),
    });
  }
  if (filters.maxWorkplaceDistance.trim()) {
    chips.push({
      id: 'maxWorkplace',
      label: `Workplace ≤ ${filters.maxWorkplaceDistance} km`,
      onRemove: () => onPatch({ maxWorkplaceDistance: '' }),
    });
  }
  if (filters.maxMetroDistance.trim()) {
    chips.push({
      id: 'maxMetro',
      label: `Metro ≤ ${filters.maxMetroDistance} km`,
      onRemove: () => onPatch({ maxMetroDistance: '' }),
    });
  }
  if (filters.maxAirportDistance.trim()) {
    chips.push({
      id: 'maxAirport',
      label: `Airport ≤ ${filters.maxAirportDistance} km`,
      onRemove: () => onPatch({ maxAirportDistance: '' }),
    });
  }
  if (filters.commute.trim()) {
    chips.push({
      id: 'commute',
      label: `Commute ≤ ${filters.commute} min`,
      onRemove: () => onPatch({ commute: '' }),
    });
  }
  if (filters.nearbySchools) {
    chips.push({
      id: 'nearbySchools',
      label: 'Near Schools',
      onRemove: () => onPatch({ nearbySchools: false }),
    });
  }
  if (filters.nearbyHospitals) {
    chips.push({
      id: 'nearbyHospitals',
      label: 'Near Hospitals',
      onRemove: () => onPatch({ nearbyHospitals: false }),
    });
  }
  if (filters.nearbyMalls) {
    chips.push({
      id: 'nearbyMalls',
      label: 'Near Malls',
      onRemove: () => onPatch({ nearbyMalls: false }),
    });
  }
  if (filters.publicTransport !== 'All') {
    chips.push({
      id: 'publicTransport',
      label: `Transit: ${filters.publicTransport}`,
      onRemove: () => onPatch({ publicTransport: 'All' }),
    });
  }
  for (const val of filters.waterSupply) {
    chips.push({
      id: `water-${val}`,
      label: `Water: ${val}`,
      onRemove: () => onPatch({ waterSupply: filters.waterSupply.filter((x) => x !== val) }),
    });
  }
  if (filters.amenity.trim()) {
    chips.push({
      id: 'amenity',
      label: `Amenity: ${filters.amenity.trim()}`,
      onRemove: () => onPatch({ amenity: '' }),
    });
  }
  if (filters.privateGarden !== 'All') {
    chips.push({
      id: 'privateGarden',
      label: `Garden: ${filters.privateGarden}`,
      onRemove: () => onPatch({ privateGarden: 'All' }),
    });
  }
  if (filters.privatePool !== 'All') {
    chips.push({
      id: 'privatePool',
      label: `Pool: ${filters.privatePool}`,
      onRemove: () => onPatch({ privatePool: 'All' }),
    });
  }
  if (filters.liftAvailable === 'Yes') {
    chips.push({
      id: 'lift',
      label: 'Lift Available',
      onRemove: () => onPatch({ liftAvailable: 'All' }),
    });
  }
  if (filters.gatedCommunity === 'Yes') {
    chips.push({
      id: 'gated',
      label: 'Gated Community',
      onRemove: () => onPatch({ gatedCommunity: 'All' }),
    });
  }
  if (filters.powerBackup === 'Yes') {
    chips.push({
      id: 'power',
      label: 'Power Backup',
      onRemove: () => onPatch({ powerBackup: 'All' }),
    });
  }
  if (filters.verifiedSeller === 'Yes') {
    chips.push({
      id: 'verifiedSeller',
      label: 'Verified Seller',
      onRemove: () => onPatch({ verifiedSeller: 'All' }),
    });
  }
  if (filters.reraRegistered === 'Registered') {
    chips.push({
      id: 'reraRegistered',
      label: 'RERA Registered',
      onRemove: () => onPatch({ reraRegistered: 'All' }),
    });
  }
  for (const val of filters.approvalType) {
    chips.push({
      id: `app-${val}`,
      label: `Approval: ${val}`,
      onRemove: () => onPatch({ approvalType: filters.approvalType.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.buildingPermitStatus) {
    chips.push({
      id: `bp-${val}`,
      label: `Permit: ${val}`,
      onRemove: () =>
        onPatch({
          buildingPermitStatus: filters.buildingPermitStatus.filter((x) => x !== val),
        }),
    });
  }
  for (const val of filters.encumbranceStatus) {
    chips.push({
      id: `enc-${val}`,
      label: `Encumbrance: ${val}`,
      onRemove: () =>
        onPatch({ encumbranceStatus: filters.encumbranceStatus.filter((x) => x !== val) }),
    });
  }
  if (filters.loanAvailability !== 'All') {
    chips.push({
      id: 'loanAvailability',
      label: `Loan: ${filters.loanAvailability}`,
      onRemove: () => onPatch({ loanAvailability: 'All' }),
    });
  }
  for (const val of filters.litigationStatus) {
    chips.push({
      id: `lit-${val}`,
      label: `Litigation: ${val}`,
      onRemove: () =>
        onPatch({ litigationStatus: filters.litigationStatus.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.floodRisk) {
    chips.push({
      id: `flood-${val}`,
      label: `Flood Risk: ${val}`,
      onRemove: () => onPatch({ floodRisk: filters.floodRisk.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.noiseLevel) {
    chips.push({
      id: `noise-${val}`,
      label: `Noise: ${val}`,
      onRemove: () => onPatch({ noiseLevel: filters.noiseLevel.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.airQuality) {
    chips.push({
      id: `air-${val}`,
      label: `Air: ${val}`,
      onRemove: () => onPatch({ airQuality: filters.airQuality.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.naturalLighting) {
    chips.push({
      id: `light-${val}`,
      label: `Lighting: ${val}`,
      onRemove: () =>
        onPatch({ naturalLighting: filters.naturalLighting.filter((x) => x !== val) }),
    });
  }
  for (const val of filters.ventilation) {
    chips.push({
      id: `vent-${val}`,
      label: `Ventilation: ${val}`,
      onRemove: () => onPatch({ ventilation: filters.ventilation.filter((x) => x !== val) }),
    });
  }
  if (filters.vastuPreference === 'Yes') {
    chips.push({
      id: 'vastu',
      label: 'Vastu Compliant',
      onRemove: () => onPatch({ vastuPreference: 'All' }),
    });
  }
  if (filters.futureExpansion !== 'All') {
    chips.push({
      id: 'futureExpansion',
      label: `Expansion: ${filters.futureExpansion}`,
      onRemove: () => onPatch({ futureExpansion: 'All' }),
    });
  }
  if (filters.minMaintenance.trim() || filters.maxMaintenance.trim()) {
    chips.push({
      id: 'maintenance',
      label: `Maint: ₹${filters.minMaintenance || 0}–₹${filters.maxMaintenance || '∞'}`,
      onRemove: () => onPatch({ minMaintenance: '', maxMaintenance: '' }),
    });
  }
  if (filters.minRentalIncome.trim()) {
    chips.push({
      id: 'minRental',
      label: `Est. Rent ≥ ${formatCurrencyCompact(Number(filters.minRentalIncome))}`,
      onRemove: () => onPatch({ minRentalIncome: '' }),
    });
  }
  if (filters.maxTotalOwnershipCost.trim()) {
    chips.push({
      id: 'maxTotalCost',
      label: `Total Ownership ≤ ${formatCurrencyCompact(Number(filters.maxTotalOwnershipCost))}`,
      onRemove: () => onPatch({ maxTotalOwnershipCost: '' }),
    });
  }
  if (filters.minAiMatchScore.trim() && Number(filters.minAiMatchScore) > 0) {
    chips.push({
      id: 'minAiMatchScore',
      label: `AI Match ≥ ${filters.minAiMatchScore}%`,
      onRemove: () => onPatch({ minAiMatchScore: '' }),
    });
  }
  for (const val of filters.constructionFeasibility) {
    chips.push({
      id: `feas-${val}`,
      label: `Feasibility: ${val}`,
      onRemove: () =>
        onPatch({
          constructionFeasibility: filters.constructionFeasibility.filter((x) => x !== val),
        }),
    });
  }

  return chips;
}

export default function ActiveFilterChips({
  filters,
  onPatch,
  onClearAll,
}: {
  filters: DiscoverFilters;
  onPatch: (patch: Partial<DiscoverFilters>) => void;
  onClearAll: () => void;
}) {
  const chips = buildActiveFilterChips(filters, onPatch);
  if (chips.length === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#CFE3E0] bg-white px-4 py-3 shadow-xs"
      aria-label="Active filters"
    >
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#48605E]">
        Active ({chips.length}):
      </span>
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={chip.onRemove}
          aria-label={`Remove filter ${chip.label}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#0E8C84]/30 bg-[#EAF4F2] px-2.5 py-1 text-xs font-medium text-[#0E8C84] transition hover:border-[#E85D4A] hover:bg-[#E85D4A]/10 hover:text-[#E85D4A]"
        >
          <span>{chip.label}</span>
          <X size={12} />
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          if (JSON.stringify(filters) !== JSON.stringify(DEFAULT_DISCOVER_FILTERS)) {
            onClearAll();
          }
        }}
        className="ml-auto text-xs font-semibold text-[#2B010B] underline-offset-2 hover:text-[#E85D4A] hover:underline"
      >
        Clear All
      </button>
    </div>
  );
}
