'use client';

import {
  CheckCircle2,
  Compass,
  Filter,
  Leaf,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  type AirQualityLevel,
  type DiscoverFilters,
  type DocumentCheckStatus,
  type FacingDirection,
  type FeasibilityOption,
  type FutureExpansionOption,
  type LightingLevel,
  type LitigationStatus,
  type PropertyKind,
  type RiskLevel,
  type VentilationLevel,
  clearIncompatibleFilters,
  validateBudgetBounds,
} from '@/lib/discover-types';
import { FilterAccordion } from './filter-accordion';

const FACING_OPTIONS: FacingDirection[] = [
  'East',
  'West',
  'North',
  'South',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
];

const QUICK_LOCALITIES = [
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

function toggleArrayValue<T extends string>(arr: T[], value: T): T[] {
  return arr.includes(value) ? arr.filter((item) => item !== value) : [...arr, value];
}

function PillCheckboxGroup<T extends string>({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: readonly T[];
  selected: readonly T[];
  onToggle: (val: T) => void;
}) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#6B5E48]">
        {label}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <label
              key={opt}
              className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all duration-150 ${
                active
                  ? 'border-[#926C15] bg-[#926C15] text-white shadow-xs'
                  : 'border-[#E6DEC8] bg-[#FFFFFF]/55 text-[#1C1710] hover:border-[#926C15]/60 hover:bg-[#FFFFFF]'
              }`}
            >
              <input
                type="checkbox"
                checked={active}
                onChange={() => onToggle(opt)}
                className="sr-only"
              />
              {active && <CheckCircle2 size={11} className="shrink-0" />}
              <span>{opt}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function formatBudgetShort(val: string, isRent: boolean): string {
  const n = Number(val);
  if (!val.trim() || !Number.isFinite(n)) return isRent ? 'Any / mo' : 'Any';
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')} L`;
  return `₹${n.toLocaleString('en-IN')}${isRent ? '/mo' : ''}`;
}

export default function DiscoverFiltersSidebar({
  filters,
  onChange,
  onApply,
  onReset,
  onSaveSearch,
  onLoadSearch,
  hasSavedSearch,
  plotDimensionsOptions,
  busy,
  statusNotice,
  mobileOpen,
  onMobileClose,
}: {
  filters: DiscoverFilters;
  onChange: (next: DiscoverFilters) => void;
  onApply: () => void;
  onReset: () => void;
  onSaveSearch: () => void;
  onLoadSearch: () => void;
  hasSavedSearch: boolean;
  plotDimensionsOptions: string[];
  busy: boolean;
  statusNotice: string;
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    specs: false,
    location: false,
    amenities: false,
    legal: false,
    environment: false,
    ai: false,
  });

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const patch = (partial: Partial<DiscoverFilters>) => onChange({ ...filters, ...partial });

  const handlePropertyTypeChange = (nextType: DiscoverFilters['type']) => {
    onChange(clearIncompatibleFilters(filters, nextType));
  };

  const budgetCheck = validateBudgetBounds(filters.minBudget, filters.maxBudget);
  const isRent = filters.purpose === 'Rent';
  const sliderMax = isRent ? 250000 : 50000000;
  const sliderStep = isRent ? 5000 : 500000;

  const isPlot = filters.type === 'plot';
  const isVilla = filters.type === 'villa';
  const isApartment = filters.type === 'apartment';
  const isCommercial = filters.type === 'office' || filters.type === 'shop';
  const isAll = filters.type === 'All';

  // Active counts per accordion section
  const basicCount = [
    filters.query.trim(),
    filters.purpose !== 'All' ? filters.purpose : '',
    filters.type !== 'All' ? filters.type : '',
    filters.status !== 'All' ? filters.status : '',
    filters.minBudget.trim(),
    filters.maxBudget.trim(),
    filters.area.trim(),
  ].filter(Boolean).length;

  const specsCount =
    filters.facing.length +
    filters.furnishing.length +
    filters.constructionStatus.length +
    filters.propertyAge.length +
    filters.floorPreference.length +
    filters.ownershipType.length +
    filters.listedBy.length +
    filters.parkingType.length +
    filters.landUse.length +
    [
      filters.beds,
      filters.bathrooms,
      filters.balconies,
      filters.floors,
      filters.parkingCapacity,
      filters.plotDimensions,
      filters.roadWidth,
      filters.cornerPlot !== 'All' ? filters.cornerPlot : '',
      filters.minSeatingCapacity,
      filters.meetingRoomAvailable !== 'All' ? filters.meetingRoomAvailable : '',
      filters.internetAvailable !== 'All' ? filters.internetAvailable : '',
      filters.access24x7 !== 'All' ? filters.access24x7 : '',
    ].filter(Boolean).length;

  const locationCount =
    filters.waterSupply.length +
    [
      filters.maxWorkplaceDistance,
      filters.maxMetroDistance,
      filters.maxAirportDistance,
      filters.commute,
      filters.nearbySchools ? '1' : '',
      filters.nearbyHospitals ? '1' : '',
      filters.nearbyMalls ? '1' : '',
      filters.publicTransport !== 'All' ? '1' : '',
    ].filter(Boolean).length;

  const amenitiesCount = [
    filters.amenity.trim(),
    filters.privateGarden !== 'All' ? '1' : '',
    filters.privatePool !== 'All' ? '1' : '',
    filters.liftAvailable !== 'All' ? '1' : '',
    filters.gatedCommunity !== 'All' ? '1' : '',
    filters.powerBackup !== 'All' ? '1' : '',
  ].filter(Boolean).length;

  const legalCount =
    filters.approvalType.length +
    filters.buildingPermitStatus.length +
    filters.encumbranceStatus.length +
    filters.litigationStatus.length +
    [
      filters.verifiedSeller !== 'All' ? '1' : '',
      filters.reraRegistered !== 'All' ? '1' : '',
      filters.loanAvailability !== 'All' ? '1' : '',
    ].filter(Boolean).length;

  const envCount =
    filters.floodRisk.length +
    filters.noiseLevel.length +
    filters.airQuality.length +
    filters.naturalLighting.length +
    filters.ventilation.length;

  const aiCount =
    filters.constructionFeasibility.length +
    [
      filters.vastuPreference !== 'All' ? '1' : '',
      filters.futureExpansion !== 'All' ? '1' : '',
      filters.minMaintenance.trim(),
      filters.maxMaintenance.trim(),
      filters.minRentalIncome.trim(),
      filters.maxTotalOwnershipCost.trim(),
      filters.minAiMatchScore.trim() && Number(filters.minAiMatchScore) > 0 ? '1' : '',
    ].filter(Boolean).length;

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#E6DEC8] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFFFFF] text-[#926C15]">
            <Search size={16} />
          </span>
          <div>
            <h2 className="!m-0 !text-base !font-semibold text-[#1C1710]">
              Filter &amp; Match
            </h2>
            <span className="text-[11px] text-[#6B5E48]">
              Dynamic {filters.type === 'All' ? 'all-category' : filters.type} filters · 7 sections
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#926C15] transition hover:bg-[#FFFFFF] hover:text-[#DBB42C]"
          >
            <RotateCcw size={13} />
            Reset
          </button>
          {mobileOpen && (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close filter drawer"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6DEC8] text-[#1C1710] lg:hidden"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Independent Scrollable Accordion Stack */}
      <div className="relative min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5">
        {/* 1. Basic Filters (Expanded by default) */}
        <FilterAccordion
          id="acc-basic"
          title="Basic Filters"
          icon={<Filter size={14} />}
          expanded={openSections.basic}
          activeCount={basicCount}
          onToggle={() => toggleSection('basic')}
        >
          <label className="!mb-0">
            Locality, district or project
            <input
              list="discover-telangana-localities"
              value={filters.query}
              placeholder="e.g. Kokapet, Warangal, villa…"
              onChange={(e) => patch({ query: e.target.value })}
            />
            <datalist id="discover-telangana-localities">
              {QUICK_LOCALITIES.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </label>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className="!mb-0">
              Buy or rent
              <select
                value={filters.purpose}
                onChange={(e) => patch({ purpose: e.target.value as DiscoverFilters['purpose'] })}
              >
                <option value="All">All</option>
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
              </select>
            </label>

            <label className="!mb-0">
              Property type
              <select
                value={filters.type}
                onChange={(e) => handlePropertyTypeChange(e.target.value as 'All' | PropertyKind)}
              >
                <option value="All">All</option>
                <option value="plot">plot</option>
                <option value="villa">villa</option>
                <option value="apartment">apartment</option>
                <option value="office">office</option>
                <option value="shop">shop</option>
              </select>
            </label>

            <label className="!mb-0">
              Availability
              <select
                value={filters.status}
                onChange={(e) => patch({ status: e.target.value as DiscoverFilters['status'] })}
              >
                <option value="All">All</option>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Sold">Sold</option>
              </select>
            </label>

            <label className="!mb-0">
              Minimum area (sq ft)
              <input
                type="number"
                min="0"
                placeholder="Any"
                value={filters.area}
                onChange={(e) => patch({ area: e.target.value })}
              />
            </label>
          </div>

          {/* Interactive Budget Range Slider & Inputs */}
          <div className="rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/55 p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#1C1710]">
              <span>Budget Range</span>
              <span className="text-[11px] font-medium text-[#926C15]">
                {formatBudgetShort(filters.minBudget || '0', isRent)} –{' '}
                {formatBudgetShort(filters.maxBudget, isRent)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="!mb-0 !text-[11px]">
                Minimum price (₹)
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={filters.minBudget}
                  onChange={(e) => patch({ minBudget: e.target.value })}
                />
              </label>
              <label className="!mb-0 !text-[11px]">
                Maximum price or monthly rent (₹)
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={filters.maxBudget}
                  onChange={(e) => patch({ maxBudget: e.target.value })}
                />
              </label>
            </div>

            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-8 text-[10px] font-semibold uppercase text-[#6B5E48]">Min</span>
                <input
                  type="range"
                  aria-label="Minimum budget slider"
                  min={0}
                  max={sliderMax}
                  step={sliderStep}
                  value={Math.min(sliderMax, Math.max(0, Number(filters.minBudget) || 0))}
                  onChange={(e) =>
                    patch({ minBudget: Number(e.target.value) > 0 ? e.target.value : '' })
                  }
                  className="h-1.5 w-full cursor-pointer accent-[#926C15]"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-[10px] font-semibold uppercase text-[#6B5E48]">Max</span>
                <input
                  type="range"
                  aria-label="Maximum budget slider"
                  min={0}
                  max={sliderMax}
                  step={sliderStep}
                  value={
                    filters.maxBudget.trim()
                      ? Math.min(sliderMax, Math.max(0, Number(filters.maxBudget)))
                      : sliderMax
                  }
                  onChange={(e) =>
                    patch({
                      maxBudget: Number(e.target.value) >= sliderMax ? '' : e.target.value,
                    })
                  }
                  className="h-1.5 w-full cursor-pointer accent-[#926C15]"
                />
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1">
              {(isRent
                ? [
                    ['₹25k–₹50k', '25000', '50000'],
                    ['₹50k–₹1L', '50000', '100000'],
                    ['₹1L–₹2L', '100000', '200000'],
                  ]
                : [
                    ['₹20L–₹50L', '2000000', '5000000'],
                    ['Up to ₹1 Cr', '', '10000000'],
                    ['Up to ₹2 Cr', '', '20000000'],
                  ]
              ).map(([label, minVal, maxVal]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => patch({ minBudget: minVal, maxBudget: maxVal })}
                  className="rounded-md border border-[#E6DEC8] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#926C15] transition hover:border-[#926C15] hover:bg-[#926C15] hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>

            {!budgetCheck.valid && (
              <p className="mt-1.5 text-[11px] font-semibold text-[#DBB42C]" role="alert">
                {budgetCheck.message}
              </p>
            )}
          </div>
        </FilterAccordion>

        {/* 2. Property Specifications (Dynamic per Property Type) */}
        <FilterAccordion
          id="acc-specs"
          title="Property Specifications"
          icon={<SlidersHorizontal size={14} />}
          expanded={openSections.specs}
          activeCount={specsCount}
          onToggle={() => toggleSection('specs')}
        >
          <PillCheckboxGroup
            label="Property Facing"
            options={FACING_OPTIONS}
            selected={filters.facing}
            onToggle={(val) => patch({ facing: toggleArrayValue(filters.facing, val) })}
          />

          {/* PLOT-SPECIFIC FIELDS */}
          {(isPlot || isAll) && (
            <div className="space-y-2.5 rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/40 p-2.5">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#926C15]">
                Plot Specifications
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <label className="!mb-0">
                  Plot dimensions
                  <select
                    value={filters.plotDimensions}
                    onChange={(e) => patch({ plotDimensions: e.target.value })}
                  >
                    <option value="">Any dimensions</option>
                    {plotDimensionsOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="!mb-0">
                  Road width
                  <select
                    value={filters.roadWidth}
                    onChange={(e) => patch({ roadWidth: e.target.value })}
                  >
                    <option value="">Any road width</option>
                    <option value="20">20 ft+</option>
                    <option value="30">30 ft+</option>
                    <option value="40">40 ft+</option>
                    <option value="60">60 ft+</option>
                  </select>
                </label>

                <label className="!mb-0">
                  Corner plot
                  <select
                    value={filters.cornerPlot}
                    onChange={(e) =>
                      patch({ cornerPlot: e.target.value as DiscoverFilters['cornerPlot'] })
                    }
                  >
                    <option value="All">All</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </label>
              </div>

              <PillCheckboxGroup
                label="Land Use"
                options={['Residential', 'Commercial', 'Mixed use'] as const}
                selected={filters.landUse}
                onToggle={(val) => patch({ landUse: toggleArrayValue(filters.landUse, val) })}
              />
            </div>
          )}

          {/* VILLA / APARTMENT FIELDS */}
          {(isVilla || isApartment || isAll) && (
            <div className="space-y-2.5 rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/40 p-2.5">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#926C15]">
                {isVilla
                  ? 'Villa Configuration'
                  : isApartment
                    ? 'Apartment Configuration'
                    : 'Home Specifications'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label className="!mb-0">
                  Minimum bedrooms
                  <select
                    value={filters.beds}
                    onChange={(e) => patch({ beds: e.target.value })}
                  >
                    <option value="">Any</option>
                    <option value="1">1+ BHK</option>
                    <option value="2">2 BHK+</option>
                    <option value="3">3 BHK+</option>
                    <option value="4">4 BHK+</option>
                    <option value="5">5 BHK+</option>
                    <option value="6">6 BHK</option>
                  </select>
                </label>

                <label className="!mb-0">
                  Number of Bathrooms
                  <select
                    value={filters.bathrooms}
                    onChange={(e) => patch({ bathrooms: e.target.value })}
                  >
                    <option value="">Any</option>
                    <option value="1">1+</option>
                    <option value="2">2+</option>
                    <option value="3">3+</option>
                    <option value="4">4+</option>
                    <option value="5">5+</option>
                  </select>
                </label>

                <label className="!mb-0">
                  Number of Balconies
                  <select
                    value={filters.balconies}
                    onChange={(e) => patch({ balconies: e.target.value })}
                  >
                    <option value="">Any</option>
                    <option value="0">0</option>
                    <option value="1">1+</option>
                    <option value="2">2+</option>
                    <option value="3">3+</option>
                  </select>
                </label>

                {(isVilla || isAll) && (
                  <label className="!mb-0">
                    Number of Floors
                    <select
                      value={filters.floors}
                      onChange={(e) => patch({ floors: e.target.value })}
                    >
                      <option value="">Any</option>
                      <option value="1">1+ floor</option>
                      <option value="2">2+ floors</option>
                      <option value="3">3+ floors</option>
                    </select>
                  </label>
                )}

                <label className="!mb-0">
                  Parking Capacity
                  <select
                    value={filters.parkingCapacity}
                    onChange={(e) => patch({ parkingCapacity: e.target.value })}
                  >
                    <option value="">Any</option>
                    <option value="1">1+ car</option>
                    <option value="2">2+ cars</option>
                    <option value="3">3+ cars</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* COMMERCIAL / OFFICE FIELDS */}
          {(isCommercial || isAll) && (
            <div className="space-y-2.5 rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/40 p-2.5">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-[#926C15]">
                Commercial &amp; Office Specs
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label className="!mb-0">
                  Seating capacity (min)
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 15"
                    value={filters.minSeatingCapacity}
                    onChange={(e) => patch({ minSeatingCapacity: e.target.value })}
                  />
                </label>
                <label className="!mb-0">
                  Meeting room
                  <select
                    value={filters.meetingRoomAvailable}
                    onChange={(e) =>
                      patch({ meetingRoomAvailable: e.target.value as 'All' | 'Yes' })
                    }
                  >
                    <option value="All">All</option>
                    <option value="Yes">Available</option>
                  </select>
                </label>
                <label className="!mb-0">
                  Internet availability
                  <select
                    value={filters.internetAvailable}
                    onChange={(e) =>
                      patch({ internetAvailable: e.target.value as 'All' | 'Yes' })
                    }
                  >
                    <option value="All">All</option>
                    <option value="Yes">Fiber ready</option>
                  </select>
                </label>
                <label className="!mb-0">
                  24/7 access
                  <select
                    value={filters.access24x7}
                    onChange={(e) => patch({ access24x7: e.target.value as 'All' | 'Yes' })}
                  >
                    <option value="All">All</option>
                    <option value="Yes">Yes</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {!isPlot && (
            <>
              <PillCheckboxGroup
                label="Furnishing Status"
                options={['Fully furnished', 'Semi-furnished', 'Unfurnished'] as const}
                selected={filters.furnishing}
                onToggle={(val) =>
                  patch({ furnishing: toggleArrayValue(filters.furnishing, val) })
                }
              />

              <PillCheckboxGroup
                label="Construction Status"
                options={['Ready to move', 'Under construction', 'Upcoming'] as const}
                selected={filters.constructionStatus}
                onToggle={(val) =>
                  patch({
                    constructionStatus: toggleArrayValue(filters.constructionStatus, val),
                  })
                }
              />

              <PillCheckboxGroup
                label="Property Age"
                options={['New', '1-5 years', '5-10 years', '10+ years'] as const}
                selected={filters.propertyAge}
                onToggle={(val) =>
                  patch({ propertyAge: toggleArrayValue(filters.propertyAge, val) })
                }
              />

              {(isApartment || isCommercial || isAll) && (
                <PillCheckboxGroup
                  label="Floor Preference"
                  options={
                    ['Ground floor', 'Lower floor', 'Middle floor', 'Higher floor'] as const
                  }
                  selected={filters.floorPreference}
                  onToggle={(val) =>
                    patch({ floorPreference: toggleArrayValue(filters.floorPreference, val) })
                  }
                />
              )}

              <PillCheckboxGroup
                label="Parking Type"
                options={['Two-wheeler', 'Car', 'Covered', 'Open'] as const}
                selected={filters.parkingType}
                onToggle={(val) =>
                  patch({ parkingType: toggleArrayValue(filters.parkingType, val) })
                }
              />
            </>
          )}

          <PillCheckboxGroup
            label="Ownership Type"
            options={['Freehold', 'Leasehold'] as const}
            selected={filters.ownershipType}
            onToggle={(val) =>
              patch({ ownershipType: toggleArrayValue(filters.ownershipType, val) })
            }
          />

          <PillCheckboxGroup
            label="Listed By"
            options={['Owner', 'Builder', 'Agent'] as const}
            selected={filters.listedBy}
            onToggle={(val) => patch({ listedBy: toggleArrayValue(filters.listedBy, val) })}
          />
        </FilterAccordion>

        {/* 3. Location & Connectivity */}
        <FilterAccordion
          id="acc-location"
          title="Location & Connectivity"
          icon={<MapPin size={14} />}
          expanded={openSections.location}
          activeCount={locationCount}
          onToggle={() => toggleSection('location')}
        >
          <div className="space-y-2.5">
            <label className="!mb-0">
              Max workplace distance:{' '}
              <span className="font-semibold text-[#926C15]">
                {filters.maxWorkplaceDistance ? `${filters.maxWorkplaceDistance} km` : 'Any'}
              </span>
              <input
                type="range"
                aria-label="Distance from workplace"
                min={0}
                max={45}
                step={1}
                value={Number(filters.maxWorkplaceDistance) || 45}
                onChange={(e) =>
                  patch({
                    maxWorkplaceDistance: Number(e.target.value) >= 45 ? '' : e.target.value,
                  })
                }
                className="mt-1 h-1.5 w-full cursor-pointer accent-[#926C15]"
              />
            </label>

            <label className="!mb-0">
              Max metro station distance:{' '}
              <span className="font-semibold text-[#926C15]">
                {filters.maxMetroDistance ? `${filters.maxMetroDistance} km` : 'Any'}
              </span>
              <input
                type="range"
                aria-label="Distance from nearest metro station"
                min={0}
                max={40}
                step={1}
                value={Number(filters.maxMetroDistance) || 40}
                onChange={(e) =>
                  patch({
                    maxMetroDistance: Number(e.target.value) >= 40 ? '' : e.target.value,
                  })
                }
                className="mt-1 h-1.5 w-full cursor-pointer accent-[#926C15]"
              />
            </label>

            <label className="!mb-0">
              Max airport distance:{' '}
              <span className="font-semibold text-[#926C15]">
                {filters.maxAirportDistance ? `${filters.maxAirportDistance} km` : 'Any'}
              </span>
              <input
                type="range"
                aria-label="Distance from airport"
                min={0}
                max={80}
                step={2}
                value={Number(filters.maxAirportDistance) || 80}
                onChange={(e) =>
                  patch({
                    maxAirportDistance: Number(e.target.value) >= 80 ? '' : e.target.value,
                  })
                }
                className="mt-1 h-1.5 w-full cursor-pointer accent-[#926C15]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="!mb-0">
                Preferred commute (minutes)
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={filters.commute}
                  onChange={(e) => patch({ commute: e.target.value })}
                />
              </label>

              <label className="!mb-0">
                Public transport
                <select
                  value={filters.publicTransport}
                  onChange={(e) =>
                    patch({
                      publicTransport: e.target.value as DiscoverFilters['publicTransport'],
                    })
                  }
                >
                  <option value="All">Any</option>
                  <option value="Metro & Bus">Metro &amp; Bus</option>
                  <option value="Bus">Bus</option>
                  <option value="Auto / Cab Only">Auto / Cab Only</option>
                  <option value="Limited">Limited</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5 rounded-lg border border-[#E6DEC8] bg-[#FFFFFF]/40 p-2.5">
              <span className="block text-[11px] font-semibold uppercase text-[#6B5E48]">
                Nearby Essential Facilities
              </span>
              {(
                [
                  ['nearbySchools', 'Nearby Schools & Colleges'],
                  ['nearbyHospitals', 'Nearby Hospitals'],
                  ['nearbyMalls', 'Nearby Shopping Malls'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="check-label !mb-0 text-xs font-medium text-[#1C1710]">
                  <input
                    type="checkbox"
                    checked={filters[key]}
                    onChange={(e) => patch({ [key]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>

            <PillCheckboxGroup
              label="Water Supply Type"
              options={['Municipal', 'Borewell', 'Both', 'Tanker'] as const}
              selected={filters.waterSupply}
              onToggle={(val) =>
                patch({ waterSupply: toggleArrayValue(filters.waterSupply, val) })
              }
            />
          </div>
        </FilterAccordion>

        {/* 4. Amenities & Facilities */}
        <FilterAccordion
          id="acc-amenities"
          title="Amenities & Facilities"
          icon={<Trees size={14} />}
          expanded={openSections.amenities}
          activeCount={amenitiesCount}
          onToggle={() => toggleSection('amenities')}
        >
          <label className="!mb-0">
            Preferred amenity
            <input
              value={filters.amenity}
              placeholder="e.g. Pool, Lift, Corner, EV"
              onChange={(e) => patch({ amenity: e.target.value })}
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            {(isVilla || isAll) && (
              <>
                <label className="!mb-0">
                  Private garden
                  <select
                    value={filters.privateGarden}
                    onChange={(e) =>
                      patch({ privateGarden: e.target.value as 'All' | 'Yes' | 'No' })
                    }
                  >
                    <option value="All">All</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </label>
                <label className="!mb-0">
                  Private swimming pool
                  <select
                    value={filters.privatePool}
                    onChange={(e) =>
                      patch({ privatePool: e.target.value as 'All' | 'Yes' | 'No' })
                    }
                  >
                    <option value="All">All</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </label>
              </>
            )}

            {(isApartment || isCommercial || isAll) && (
              <label className="!mb-0">
                Lift availability
                <select
                  value={filters.liftAvailable}
                  onChange={(e) => patch({ liftAvailable: e.target.value as 'All' | 'Yes' })}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                </select>
              </label>
            )}

            {!isCommercial && (
              <label className="!mb-0">
                Gated community
                <select
                  value={filters.gatedCommunity}
                  onChange={(e) => patch({ gatedCommunity: e.target.value as 'All' | 'Yes' })}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                </select>
              </label>
            )}

            {!isPlot && (
              <label className="!mb-0">
                Power backup
                <select
                  value={filters.powerBackup}
                  onChange={(e) => patch({ powerBackup: e.target.value as 'All' | 'Yes' })}
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                </select>
              </label>
            )}
          </div>
        </FilterAccordion>

        {/* 5. Legal & Verification */}
        <FilterAccordion
          id="acc-legal"
          title="Legal & Verification"
          icon={<ShieldCheck size={14} />}
          expanded={openSections.legal}
          activeCount={legalCount}
          onToggle={() => toggleSection('legal')}
        >
          <div className="grid grid-cols-2 gap-2">
            <label className="!mb-0">
              Verified seller
              <select
                value={filters.verifiedSeller}
                onChange={(e) => patch({ verifiedSeller: e.target.value as 'All' | 'Yes' })}
              >
                <option value="All">All</option>
                <option value="Yes">Yes</option>
              </select>
            </label>

            <label className="!mb-0">
              RERA registration
              <select
                value={filters.reraRegistered}
                onChange={(e) =>
                  patch({ reraRegistered: e.target.value as 'All' | 'Registered' })
                }
              >
                <option value="All">All</option>
                <option value="Registered">Registered</option>
              </select>
            </label>

            <label className="col-span-2 !mb-0">
              Loan availability
              <select
                value={filters.loanAvailability}
                onChange={(e) =>
                  patch({
                    loanAvailability: e.target.value as 'All' | 'Available' | 'Not available',
                  })
                }
              >
                <option value="All">All</option>
                <option value="Available">Available</option>
                <option value="Not available">Not available</option>
              </select>
            </label>
          </div>

          <PillCheckboxGroup
            label="Property Approval"
            options={['HMDA', 'GHMC', 'DTCP', 'Other'] as const}
            selected={filters.approvalType}
            onToggle={(val) =>
              patch({ approvalType: toggleArrayValue(filters.approvalType, val) })
            }
          />

          <PillCheckboxGroup
            label="Building Permit Status"
            options={['Verified', 'Pending', 'Unknown'] as const satisfies readonly DocumentCheckStatus[]}
            selected={filters.buildingPermitStatus}
            onToggle={(val) =>
              patch({
                buildingPermitStatus: toggleArrayValue(filters.buildingPermitStatus, val),
              })
            }
          />

          <PillCheckboxGroup
            label="Encumbrance Document Status"
            options={['Verified', 'Pending', 'Unknown'] as const satisfies readonly DocumentCheckStatus[]}
            selected={filters.encumbranceStatus}
            onToggle={(val) =>
              patch({ encumbranceStatus: toggleArrayValue(filters.encumbranceStatus, val) })
            }
          />

          <PillCheckboxGroup
            label="Litigation Status"
            options={['No known disputes', 'Disputed', 'Unknown'] as const satisfies readonly LitigationStatus[]}
            selected={filters.litigationStatus}
            onToggle={(val) =>
              patch({ litigationStatus: toggleArrayValue(filters.litigationStatus, val) })
            }
          />

          <p className="!m-0 text-[11px] leading-relaxed text-[#6B5E48]">
            Live seller badges require Admin approval. Sample properties keep synthetic demo flags separate from production records.
          </p>
        </FilterAccordion>

        {/* 6. Environmental Factors */}
        <FilterAccordion
          id="acc-env"
          title="Environmental Factors"
          icon={<Leaf size={14} />}
          expanded={openSections.environment}
          activeCount={envCount}
          onToggle={() => toggleSection('environment')}
        >
          <PillCheckboxGroup
            label="Flood Risk Level"
            options={['Low', 'Medium', 'High', 'Unknown'] as const satisfies readonly RiskLevel[]}
            selected={filters.floodRisk}
            onToggle={(val) => patch({ floodRisk: toggleArrayValue(filters.floodRisk, val) })}
          />

          <PillCheckboxGroup
            label="Noise Level"
            options={['Low', 'Medium', 'High', 'Unknown'] as const satisfies readonly RiskLevel[]}
            selected={filters.noiseLevel}
            onToggle={(val) => patch({ noiseLevel: toggleArrayValue(filters.noiseLevel, val) })}
          />

          <PillCheckboxGroup
            label="Air Quality"
            options={['Good', 'Moderate', 'Poor', 'Unknown'] as const satisfies readonly AirQualityLevel[]}
            selected={filters.airQuality}
            onToggle={(val) => patch({ airQuality: toggleArrayValue(filters.airQuality, val) })}
          />

          <PillCheckboxGroup
            label="Natural Lighting"
            options={['Low', 'Moderate', 'High', 'Unknown'] as const satisfies readonly LightingLevel[]}
            selected={filters.naturalLighting}
            onToggle={(val) =>
              patch({ naturalLighting: toggleArrayValue(filters.naturalLighting, val) })
            }
          />

          <PillCheckboxGroup
            label="Ventilation"
            options={['Basic', 'Moderate', 'Excellent', 'Unknown'] as const satisfies readonly VentilationLevel[]}
            selected={filters.ventilation}
            onToggle={(val) =>
              patch({ ventilation: toggleArrayValue(filters.ventilation, val) })
            }
          />
        </FilterAccordion>

        {/* 7. AI Smart Filters */}
        <FilterAccordion
          id="acc-ai"
          title="AI Smart Filters"
          icon={<Sparkles size={14} />}
          expanded={openSections.ai}
          activeCount={aiCount}
          onToggle={() => toggleSection('ai')}
        >
          <div className="grid grid-cols-2 gap-2">
            {!isCommercial && (
              <label className="!mb-0">
                Vastu preference
                <select
                  value={filters.vastuPreference}
                  onChange={(e) =>
                    patch({ vastuPreference: e.target.value as 'All' | 'Yes' })
                  }
                >
                  <option value="All">Any</option>
                  <option value="Yes">Vastu-compliant only</option>
                </select>
              </label>
            )}

            {(isPlot || isVilla || isAll) && (
              <label className="!mb-0">
                Future expansion possibility
                <select
                  value={filters.futureExpansion}
                  onChange={(e) =>
                    patch({
                      futureExpansion: e.target.value as 'All' | FutureExpansionOption,
                    })
                  }
                >
                  <option value="All">All</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </label>
            )}

            <label className="!mb-0">
              Min monthly maintenance (₹)
              <input
                type="number"
                min="0"
                placeholder="Min ₹"
                value={filters.minMaintenance}
                onChange={(e) => patch({ minMaintenance: e.target.value })}
              />
            </label>

            <label className="!mb-0">
              Max monthly maintenance (₹)
              <input
                type="number"
                min="0"
                placeholder="Max ₹"
                value={filters.maxMaintenance}
                onChange={(e) => patch({ maxMaintenance: e.target.value })}
              />
            </label>

            <label className="!mb-0">
              Min est. rental income (₹/mo)
              <input
                type="number"
                min="0"
                placeholder="Any"
                value={filters.minRentalIncome}
                onChange={(e) => patch({ minRentalIncome: e.target.value })}
              />
            </label>

            <label className="!mb-0">
              Max total ownership cost (₹)
              <input
                type="number"
                min="0"
                placeholder="Incl. reg & taxes"
                value={filters.maxTotalOwnershipCost}
                onChange={(e) => patch({ maxTotalOwnershipCost: e.target.value })}
              />
            </label>
          </div>

          <label className="!mb-0">
            Minimum AI Property Match Score:{' '}
            <span className="font-semibold text-[#926C15]">
              {filters.minAiMatchScore && Number(filters.minAiMatchScore) > 0
                ? `${filters.minAiMatchScore}%`
                : 'Any'}
            </span>
            <input
              type="range"
              aria-label="Minimum AI Property Match Score"
              min={0}
              max={95}
              step={5}
              value={Number(filters.minAiMatchScore) || 0}
              onChange={(e) =>
                patch({ minAiMatchScore: Number(e.target.value) > 0 ? e.target.value : '' })
              }
              className="mt-1 h-1.5 w-full cursor-pointer accent-[#926C15]"
            />
          </label>

          {(isPlot || isAll) && (
            <PillCheckboxGroup
              label="Construction Feasibility"
              options={['Suitable', 'Needs Review', 'Unknown'] as const satisfies readonly FeasibilityOption[]}
              selected={filters.constructionFeasibility}
              onToggle={(val) =>
                patch({
                  constructionFeasibility: toggleArrayValue(filters.constructionFeasibility, val),
                })
              }
            />
          )}
        </FilterAccordion>
      </div>

      {/* Sticky Footer Action Controls */}
      <div className="shrink-0 space-y-2 border-t border-[#E6DEC8] bg-white px-4 py-3.5">
        <button
          type="button"
          onClick={() => {
            onApply();
            if (mobileOpen) onMobileClose();
          }}
          disabled={!budgetCheck.valid || busy}
          className="button primary w-full justify-center !bg-[#926C15] hover:!bg-[#DBB42C]"
        >
          <Compass size={16} />
          {busy ? 'Filtering properties…' : 'Apply Filters'}
        </button>

        <div className="flex flex-col gap-1.5">
          <button type="button" className="button secondary w-full" onClick={onSaveSearch}>
            Save search on device
          </button>
          {hasSavedSearch && (
            <button type="button" className="text-button justify-center" onClick={onLoadSearch}>
              Load saved search
            </button>
          )}
        </div>

        {statusNotice && (
          <p className="!m-0 text-xs text-[#926C15]" role="status">
            {statusNotice}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Property discovery filters"
        className="hidden overflow-clip rounded-2xl border border-[#E6DEC8] bg-white shadow-sm lg:sticky lg:top-[92px] lg:col-span-4 lg:flex lg:max-h-[calc(100vh-110px)] lg:flex-col"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#926C15]/55 backdrop-blur-xs lg:hidden"
          onClick={onMobileClose}
        >
          <aside
            aria-label="Mobile property discovery filters"
            className="flex h-full w-full max-w-sm flex-col overflow-clip bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
