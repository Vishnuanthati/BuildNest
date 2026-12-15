'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  BarChart3,
  Bookmark,
  Check,
  Compass,
  Crosshair,
  ExternalLink,
  Heart,
  Home,
  Layers,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Printer,
  Route,
  Search,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { money, type Listing } from '@/lib/data';

type CompareCategory = 'plot' | 'villa';

interface RecommendationResponse {
  scores: Array<{
    id: string;
    name: string;
    matchScore: number;
    valueScore: number;
    connectivityScore: number;
    amenityScore: number;
    investmentSignal: string;
  }>;
  bestBudgetId: string;
  bestBudgetName: string;
  bestConnectivityId: string;
  bestConnectivityName: string;
  bestAmenitiesId: string;
  bestAmenitiesName: string;
  bestValueId: string;
  bestValueName: string;
  recommendedId: string;
  recommendedName: string;
  explanation: string;
  disclaimer: string;
}

interface RouteComparisonItem {
  propertyId: string;
  name: string;
  locality: string;
  coordinates: { lat: number; lng: number };
  distanceKm: number;
  estimatedMinutes: number;
  primaryRouteSummary: string;
  alternativeRouteSummary: string;
  roadConnectivity: string;
  connectivityScore: number;
  nearby: NonNullable<Listing['nearby']>;
}

interface RouteResponse {
  origin: { label: string; lat: number; lng: number; source: string };
  routes: RouteComparisonItem[];
  note: string;
}

const STORAGE_KEY = 'buildvista-compare-v1';

function na(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === '') return 'Not Available';
  return String(value);
}

function pricePerSqYard(p: Listing): number {
  const sqYards = p.area / 9;
  return sqYards > 0 ? Math.round(p.price / sqYards) : 0;
}

function pricePerSqFt(p: Listing): number {
  const area = p.builtUpArea ?? p.area;
  return area > 0 ? Math.round(p.price / area) : 0;
}

export default function ComparePropertiesPage({
  ownerId,
  properties,
  favorites,
  onSaveFavorite,
  onViewProperty,
  onScheduleVisit,
  onBack,
  tell,
}: {
  ownerId: string;
  properties: Listing[];
  favorites: string[];
  onSaveFavorite: (l: Listing) => void;
  onViewProperty: (l: Listing) => void;
  onScheduleVisit: (l: Listing) => void;
  onBack: () => void;
  tell: (s: string) => void;
}) {
  const [category, setCategory] = useState<CompareCategory>('plot');
  const [plotIds, setPlotIds] = useState<string[]>([]);
  const [villaIds, setVillaIds] = useState<string[]>([]);
  const [savedSnapshots, setSavedSnapshots] = useState<
    Array<{ id: string; name: string; category: CompareCategory; propertyIds: string[]; createdAt: string }>
  >([]);

  const [exploreMode, setExploreMode] = useState<'none' | 'plot' | 'villa'>('none');
  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreSort, setExploreSort] = useState<'price-asc' | 'price-desc' | 'area-desc'>('price-asc');
  const [exploreFacing, setExploreFacing] = useState('All');
  const [exploreBedrooms, setExploreBedrooms] = useState(0);

  const [showOnlyDiff, setShowOnlyDiff] = useState(false);
  const [highlightBest, setHighlightBest] = useState(true);

  const [priority, setPriority] = useState<'balanced' | 'budget' | 'connectivity' | 'amenities' | 'investment'>('balanced');
  const [budgetTarget, setBudgetTarget] = useState('');
  const [recommendation, setRecommendation] = useState<RecommendationResponse | null>(null);
  const [loadingRec, setLoadingRec] = useState(false);

  const [originInput, setOriginInput] = useState('HITEC City, Hyderabad');
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [routeReport, setRouteReport] = useState<RouteResponse | null>(null);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [focusedMapId, setFocusedMapId] = useState<string | null>(null);

  // Restore saved comparison selections (and URL share query params if any)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qCat = params.get('cat');
      const qIds = params.get('ids')?.split(',').filter(Boolean);
      if ((qCat === 'plot' || qCat === 'villa') && qIds?.length) {
        setCategory(qCat);
        if (qCat === 'plot') setPlotIds(qIds);
        else setVillaIds(qIds);
        return;
      }

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.category === 'plot' || parsed.category === 'villa') setCategory(parsed.category);
        if (Array.isArray(parsed.plotIds)) setPlotIds(parsed.plotIds);
        if (Array.isArray(parsed.villaIds)) setVillaIds(parsed.villaIds);
        if (Array.isArray(parsed.savedSnapshots)) setSavedSnapshots(parsed.savedSnapshots);
      }
    } catch {}

    void fetch('/api/compare/state', {
      headers: { 'x-buildvista-owner': ownerId },
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.state) return;
        const s = d.state;
        setPlotIds((prev) => (prev.length ? prev : s.plotIds || []));
        setVillaIds((prev) => (prev.length ? prev : s.villaIds || []));
        if (Array.isArray(s.savedSnapshots) && s.savedSnapshots.length) {
          setSavedSnapshots(s.savedSnapshots);
        }
      })
      .catch(() => {});
  }, [ownerId]);

  function persistState(
    nextCat: CompareCategory,
    nextPlots: string[],
    nextVillas: string[],
    nextSnaps = savedSnapshots
  ) {
    const payload = {
      category: nextCat,
      plotIds: nextPlots,
      villaIds: nextVillas,
      savedSnapshots: nextSnaps,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    void fetch('/api/compare/state', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-buildvista-owner': ownerId,
      },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }

  const activeIds = category === 'plot' ? plotIds : villaIds;

  const selectedProperties = useMemo(
    () =>
      activeIds
        .map((id) => properties.find((p) => p.id === id && p.kind === category))
        .filter((p): p is Listing => Boolean(p)),
    [activeIds, properties, category]
  );

  const addableCandidates = useMemo(
    () =>
      properties.filter(
        (p) => p.kind === category && p.status === 'Available' && !activeIds.includes(p.id)
      ),
    [properties, category, activeIds]
  );

  const exploreItems = useMemo(() => {
    if (exploreMode === 'none') return [];
    const base = properties.filter(
      (p) =>
        p.kind === exploreMode &&
        p.status === 'Available' &&
        `${p.name} ${p.locality} ${p.district}`.toLowerCase().includes(exploreQuery.toLowerCase()) &&
        (exploreFacing === 'All' || p.facing === exploreFacing) &&
        (!exploreBedrooms || (p.bedrooms ?? 0) >= exploreBedrooms)
    );
    return [...base].sort((a, b) => {
      if (exploreSort === 'price-asc') return a.price - b.price;
      if (exploreSort === 'price-desc') return b.price - a.price;
      return b.area - a.area;
    });
  }, [exploreMode, properties, exploreQuery, exploreFacing, exploreBedrooms, exploreSort]);

  function toggleCompare(item: Listing) {
    if (item.kind === 'plot') {
      const exists = plotIds.includes(item.id);
      const nextPlots = exists ? plotIds.filter((id) => id !== item.id) : [...plotIds, item.id];
      setCategory('plot');
      setPlotIds(nextPlots);
      persistState('plot', nextPlots, villaIds);
      tell(exists ? `Removed ${item.name} from plot comparison.` : `Added ${item.name} to plot comparison.`);
    } else {
      const exists = villaIds.includes(item.id);
      const nextVillas = exists ? villaIds.filter((id) => id !== item.id) : [...villaIds, item.id];
      setCategory('villa');
      setVillaIds(nextVillas);
      persistState('villa', plotIds, nextVillas);
      tell(exists ? `Removed ${item.name} from villa comparison.` : `Added ${item.name} to villa comparison.`);
    }
  }

  function addById(id: string) {
    const item = properties.find((p) => p.id === id);
    if (!item) return;
    toggleCompare(item);
  }

  function clearCurrentCategory() {
    if (category === 'plot') {
      setPlotIds([]);
      persistState('plot', [], villaIds);
    } else {
      setVillaIds([]);
      persistState('villa', plotIds, []);
    }
    setRecommendation(null);
    setRouteReport(null);
    tell(`Cleared selected ${category}s from comparison.`);
  }

  // Fetch AI Recommendation whenever selected properties or preferences change
  useEffect(() => {
    if (selectedProperties.length === 0) {
      setRecommendation(null);
      return;
    }
    let cancelled = false;
    setLoadingRec(true);
    void fetch('/api/compare/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        propertyIds: selectedProperties.map((p) => p.id),
        budgetMaxInr: Number(budgetTarget) > 0 ? Number(budgetTarget) : undefined,
        priority,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.recommendedId) setRecommendation(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRec(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProperties, priority, budgetTarget]);

  async function runCompareRoutes(customCoords?: { lat: number; lng: number } | null) {
    if (!selectedProperties.length) return;
    setLoadingRoutes(true);
    try {
      const coordsToUse = customCoords === undefined ? originCoords : customCoords;
      const res = await fetch('/api/compare/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyIds: selectedProperties.map((p) => p.id),
          originLabel: originInput,
          originLat: coordsToUse?.lat,
          originLng: coordsToUse?.lng,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Route lookup failed.');
      setRouteReport(json);
      if (selectedProperties[0]) setFocusedMapId(selectedProperties[0].id);
      tell('Calculated route distances and travel times for compared properties.');
    } catch (e) {
      tell((e as Error).message);
    } finally {
      setLoadingRoutes(false);
    }
  }

  function requestCurrentLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      tell('Geolocation is unavailable in this browser. Enter a location manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setOriginCoords(coords);
        setOriginInput(`Current GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`);
        void runCompareRoutes(coords);
      },
      () => {
        tell('Location permission declined. Enter your starting locality manually.');
      },
      { timeout: 8000 }
    );
  }

  function handleSaveSnapshot() {
    if (!selectedProperties.length) return;
    const snap = {
      id: crypto.randomUUID(),
      name: `${category === 'plot' ? 'Plots' : 'Villas'} (${selectedProperties.length}) · ${new Date().toLocaleDateString()}`,
      category,
      propertyIds: selectedProperties.map((p) => p.id),
      createdAt: new Date().toISOString(),
    };
    const nextSnaps = [snap, ...savedSnapshots].slice(0, 12);
    setSavedSnapshots(nextSnaps);
    persistState(category, plotIds, villaIds, nextSnaps);
    tell(`Saved comparison "${snap.name}".`);
  }

  async function handleShareComparison() {
    if (!selectedProperties.length) return;
    const url = `${window.location.origin}/compare?cat=${category}&ids=${selectedProperties
      .map((p) => p.id)
      .join(',')}`;
    try {
      await navigator.clipboard.writeText(url);
      tell('Shareable comparison link copied to clipboard.');
    } catch {
      tell(`Share link: ${url}`);
    }
  }

  // Build full 23 Plot rows & 25 Villa rows
  const plotRows: Array<{
    key: string;
    label: string;
    value: (p: Listing) => string;
    best?: (items: Listing[]) => string | null;
  }> = [
    { key: 'name', label: 'Plot Name', value: (p) => p.name },
    { key: 'id', label: 'Property ID', value: (p) => p.id.slice(0, 8).toUpperCase() },
    { key: 'location', label: 'Location', value: (p) => `${p.locality}, ${p.district}` },
    {
      key: 'area',
      label: 'Total Plot Area',
      value: (p) => `${p.area.toLocaleString('en-IN')} sq ft`,
      best: (items) => items.reduce((a, b) => (b.area > a.area ? b : a)).id,
    },
    { key: 'dimensions', label: 'Plot Dimensions', value: (p) => `${p.width} × ${p.depth} ft` },
    {
      key: 'price',
      label: 'Total Price',
      value: (p) => `${money(p.price)} (₹${p.price.toLocaleString('en-IN')})`,
      best: (items) => items.reduce((a, b) => (b.price < a.price ? b : a)).id,
    },
    {
      key: 'sqyd',
      label: 'Price per Square Yard',
      value: (p) => `₹${pricePerSqYard(p).toLocaleString('en-IN')} / sq yd`,
      best: (items) =>
        items.reduce((a, b) => (pricePerSqYard(b) < pricePerSqYard(a) ? b : a)).id,
    },
    { key: 'facing', label: 'Facing Direction', value: (p) => `${p.facing} Facing` },
    {
      key: 'roadWidth',
      label: 'Road Width',
      value: (p) => (p.roadWidthFt ? `${p.roadWidthFt} ft` : 'Not Available'),
      best: (items) =>
        items.reduce((a, b) => ((b.roadWidthFt ?? 0) > (a.roadWidthFt ?? 0) ? b : a)).id,
    },
    { key: 'connectivity', label: 'Road Connectivity', value: (p) => na(p.roadConnectivity) },
    { key: 'nearby', label: 'Nearby Facilities', value: (p) => na(p.nearbyFacilities) },
    { key: 'water', label: 'Water Availability', value: (p) => na(p.waterAvailability) },
    { key: 'electricity', label: 'Electricity Availability', value: (p) => na(p.electricityAvailability) },
    { key: 'drainage', label: 'Drainage Facilities', value: (p) => na(p.drainageFacilities) },
    { key: 'approval', label: 'Layout Approval Status', value: (p) => na(p.layoutApprovalStatus) },
    { key: 'rera', label: 'RERA Registration Status', value: (p) => na(p.reraStatus) },
    { key: 'legal', label: 'Legal Documentation Availability', value: (p) => na(p.legalDocumentation) },
    { key: 'suitability', label: 'Construction Suitability', value: (p) => na(p.constructionSuitability) },
    {
      key: 'buildCost',
      label: 'Estimated Construction Cost',
      value: (p) =>
        p.estimatedConstructionCost ? money(p.estimatedConstructionCost) : 'Not Available',
    },
    { key: 'futureDev', label: 'Future Development Potential', value: (p) => na(p.futureDevelopmentPotential) },
    { key: 'investment', label: 'Estimated Investment Potential', value: (p) => na(p.investmentPotential) },
    { key: 'status', label: 'Property Availability', value: (p) => p.status },
  ];

  const villaRows: Array<{
    key: string;
    label: string;
    value: (p: Listing) => string;
    best?: (items: Listing[]) => string | null;
  }> = [
    { key: 'name', label: 'Villa Name', value: (p) => p.name },
    { key: 'id', label: 'Property ID', value: (p) => p.id.slice(0, 8).toUpperCase() },
    { key: 'location', label: 'Location', value: (p) => `${p.locality}, ${p.district}` },
    {
      key: 'price',
      label: 'Total Price',
      value: (p) => `${money(p.price)} (₹${p.price.toLocaleString('en-IN')})`,
      best: (items) => items.reduce((a, b) => (b.price < a.price ? b : a)).id,
    },
    {
      key: 'plotArea',
      label: 'Plot Area',
      value: (p) => `${p.area.toLocaleString('en-IN')} sq ft`,
      best: (items) => items.reduce((a, b) => (b.area > a.area ? b : a)).id,
    },
    {
      key: 'builtUp',
      label: 'Built-Up Area',
      value: (p) => (p.builtUpArea ? `${p.builtUpArea.toLocaleString('en-IN')} sq ft` : 'Not Available'),
      best: (items) =>
        items.reduce((a, b) => ((b.builtUpArea ?? 0) > (a.builtUpArea ?? 0) ? b : a)).id,
    },
    {
      key: 'sqft',
      label: 'Price per Square Foot',
      value: (p) => `₹${pricePerSqFt(p).toLocaleString('en-IN')} / sq ft`,
      best: (items) => items.reduce((a, b) => (pricePerSqFt(b) < pricePerSqFt(a) ? b : a)).id,
    },
    {
      key: 'bedrooms',
      label: 'Bedrooms',
      value: (p) => (p.bedrooms ? `${p.bedrooms} BHK` : 'Not Available'),
      best: (items) => items.reduce((a, b) => ((b.bedrooms ?? 0) > (a.bedrooms ?? 0) ? b : a)).id,
    },
    {
      key: 'bathrooms',
      label: 'Bathrooms',
      value: (p) => (p.bathrooms ? `${p.bathrooms} Bathrooms` : 'Not Available'),
    },
    { key: 'floors', label: 'Number of Floors', value: (p) => (p.floors ? `${p.floors} Floors` : 'Not Available') },
    { key: 'parking', label: 'Parking Availability', value: (p) => na(p.parkingAvailability) },
    { key: 'furnishing', label: 'Furnishing Status', value: (p) => na(p.furnishingStatus) },
    { key: 'interior', label: 'Interior Design', value: (p) => na(p.interiorDesignNote) },
    { key: 'garden', label: 'Garden Availability', value: (p) => na(p.gardenAvailability) },
    { key: 'pool', label: 'Swimming Pool', value: (p) => na(p.swimmingPool) },
    { key: 'security', label: 'Security Facilities', value: (p) => na(p.securityFacilities) },
    {
      key: 'amenities',
      label: 'Amenities',
      value: (p) => (p.amenities?.length ? p.amenities.join(', ') : 'Not Available'),
    },
    {
      key: 'maintenance',
      label: 'Maintenance Charges',
      value: (p) =>
        p.maintenanceCharges ? `₹${p.maintenanceCharges.toLocaleString('en-IN')} / month` : 'Not Available',
    },
    { key: 'construction', label: 'Construction Status', value: (p) => na(p.construction) },
    {
      key: 'handover',
      label: 'Possession Date',
      value: (p) => (p.construction === 'Ready' ? 'Ready for Possession' : na(p.handover)),
    },
    { key: 'legal', label: 'Legal Documentation Availability', value: (p) => na(p.legalDocumentation) },
    {
      key: 'connectivity',
      label: 'Connectivity',
      value: (p) =>
        `${p.connectivityScore ? `${p.connectivityScore}/100 · ` : ''}${na(p.roadConnectivity)}`,
      best: (items) =>
        items.reduce((a, b) => ((b.connectivityScore ?? 0) > (a.connectivityScore ?? 0) ? b : a))
          .id,
    },
    { key: 'resale', label: 'Estimated Resale Potential', value: (p) => na(p.resalePotential) },
    { key: 'status', label: 'Property Availability', value: (p) => p.status },
  ];

  const rows = category === 'plot' ? plotRows : villaRows;
  const visibleRows = showOnlyDiff
    ? rows.filter((r) => {
        const vals = new Set(selectedProperties.map((p) => r.value(p)));
        return vals.size > 1;
      })
    : rows;

  const maxPrice = Math.max(1, ...selectedProperties.map((p) => p.price));
  const focusedProp =
    selectedProperties.find((p) => p.id === focusedMapId) ?? selectedProperties[0] ?? null;

  return (
    <section className="section page-section space-y-8">
      {/* Top Back Link (matching reference design) */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full border border-[#CFE3E0] bg-white px-4 py-2 text-xs font-semibold text-[#0E8C84] shadow-xs transition hover:border-[#0E8C84] hover:bg-[#EAF4F2]"
        >
          <ArrowLeft size={14} />
          Back to Discover
        </button>
      </div>

      {/* Reference-Matched Page Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#CFE3E0] pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#0E8C84]">
            <span className="inline-block h-[2px] w-4 rounded-full bg-[#E85D4A]" />
            SIDE-BY-SIDE PROPERTY ANALYSIS
          </div>
          <h1 className="mt-2 flex items-center gap-3 !text-3xl !font-bold !tracking-tight text-[#152423] sm:!text-4xl">
            <ArrowLeftRight size={28} className="shrink-0 text-[#0E8C84]" />
            <span>Compare Properties</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#48605E]">
            Compare multiple properties side-by-side based on pricing, location, connectivity, amenities and investment potential.
          </p>
        </div>

        {/* Right Controls: + Add Another Property Dropdown, Clear All & Count */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#CFE3E0] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setCategory('plot');
                persistState('plot', plotIds, villaIds);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                category === 'plot' ? 'bg-[#0E8C84] text-white' : 'text-[#48605E] hover:text-[#152423]'
              }`}
            >
              Plots ({plotIds.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory('villa');
                persistState('villa', plotIds, villaIds);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                category === 'villa' ? 'bg-[#0E8C84] text-white' : 'text-[#48605E] hover:text-[#152423]'
              }`}
            >
              Villas ({villaIds.length})
            </button>
          </div>

          <select
            aria-label="Add Another Property"
            value=""
            onChange={(e) => {
              if (e.target.value) addById(e.target.value);
            }}
            className="!min-h-0 !w-auto min-w-[210px] rounded-xl border border-[#CFE3E0] bg-white !px-3.5 !py-2.5 text-xs font-semibold text-[#152423] shadow-xs"
          >
            <option value="">+ Add Another Property</option>
            {addableCandidates.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {money(p.price)}
              </option>
            ))}
          </select>

          {selectedProperties.length > 0 && (
            <>
              <span className="rounded-full bg-[#EAF4F2] px-3 py-1.5 text-xs font-semibold text-[#0E8C84]">
                {selectedProperties.length} Selected
              </span>
              <button
                type="button"
                onClick={clearCurrentCategory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#C6422F] transition hover:border-[#C6422F]"
              >
                <Trash2 size={13} /> Clear All
              </button>
            </>
          )}
        </div>
      </div>

      {/* Empty State Section (matching reference dashed rounded box) */}
      {selectedProperties.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#CFE3E0] bg-white px-6 py-16 text-center shadow-xs">
          <div className="animate-bounce flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4F2] text-[#0E8C84]">
            <ArrowLeftRight size={28} strokeWidth={2.2} />
          </div>
          <h2 className="mt-4 !text-xl !font-bold text-[#152423]">
            No properties selected for comparison.
          </h2>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[#48605E] sm:text-sm">
            Explore plots or villas and select your preferred properties to compare side-by-side.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCategory('plot');
                setExploreMode('plot');
                setExploreFacing('All');
                setExploreBedrooms(0);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0E8C84] px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0A6B65]"
            >
              <MapIcon size={15} />
              Explore Plots
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory('villa');
                setExploreMode('villa');
                setExploreFacing('All');
                setExploreBedrooms(0);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2B010B] px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#E85D4A]"
            >
              <Home size={15} />
              Explore Villas
            </button>
          </div>
        </div>
      )}

      {/* Quick Explore Plots / Explore Villas Toggle Bar when already comparing */}
      {selectedProperties.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CFE3E0] bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExploreMode((m) => (m === 'plot' ? 'none' : 'plot'))}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                exploreMode === 'plot'
                  ? 'bg-[#0E8C84] text-white'
                  : 'border border-[#CFE3E0] bg-[#EAF4F2] text-[#0E8C84]'
              }`}
            >
              <Plus size={14} /> Explore Plots
            </button>
            <button
              type="button"
              onClick={() => setExploreMode((m) => (m === 'villa' ? 'none' : 'villa'))}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                exploreMode === 'villa'
                  ? 'bg-[#2B010B] text-white'
                  : 'border border-[#CFE3E0] bg-[#EAF4F2] text-[#2B010B]'
              }`}
            >
              <Plus size={14} /> Explore Villas
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#152423] hover:border-[#0E8C84]"
            >
              <Bookmark size={13} /> Save Comparison
            </button>
            <button
              type="button"
              onClick={() => void handleShareComparison()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#152423] hover:border-[#0E8C84]"
            >
              <Share2 size={13} /> Share Comparison
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0E8C84] hover:border-[#0E8C84]"
            >
              <Printer size={13} /> Download PDF
            </button>
          </div>
        </div>
      )}

      {/* Explore Plots or Explore Villas Browser */}
      {exploreMode !== 'none' && (
        <div className="space-y-5 rounded-3xl border border-[#CFE3E0] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFE3E0] pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0E8C84]">
                {exploreMode === 'plot' ? 'Available Plot Listings' : 'Available Villa Listings'}
              </span>
              <h2 className="mt-1 !text-2xl font-semibold text-[#152423]">
                {exploreMode === 'plot' ? 'Explore Plots to Compare' : 'Explore Villas to Compare'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setExploreMode('none')}
              className="inline-flex items-center gap-1 rounded-full border border-[#CFE3E0] px-3 py-1.5 text-xs font-semibold text-[#48605E] hover:text-[#152423]"
            >
              <X size={14} /> Close Explorer
            </button>
          </div>

          {/* Search, Sorting & Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-3 text-[#48605E]" />
              <input
                value={exploreQuery}
                onChange={(e) => setExploreQuery(e.target.value)}
                placeholder={`Search ${exploreMode}s by locality or name…`}
                className="!pl-9"
              />
            </div>

            <select
              aria-label="Sort listings"
              value={exploreSort}
              onChange={(e) => setExploreSort(e.target.value as typeof exploreSort)}
            >
              <option value="price-asc">Sort: Price Low to High</option>
              <option value="price-desc">Sort: Price High to Low</option>
              <option value="area-desc">Sort: Largest Area First</option>
            </select>

            <select
              aria-label="Filter facing"
              value={exploreFacing}
              onChange={(e) => setExploreFacing(e.target.value)}
            >
              {['All', 'North', 'East', 'South', 'West'].map((dir) => (
                <option key={dir} value={dir}>
                  {dir === 'All' ? 'Any Facing' : `${dir} Facing`}
                </option>
              ))}
            </select>

            {exploreMode === 'villa' ? (
              <select
                aria-label="Filter minimum bedrooms"
                value={exploreBedrooms}
                onChange={(e) => setExploreBedrooms(Number(e.target.value))}
              >
                <option value={0}>Any Bedrooms</option>
                <option value={3}>3+ Bedrooms</option>
                <option value={4}>4+ Bedrooms</option>
                <option value={5}>5+ Bedrooms</option>
              </select>
            ) : (
              <div className="flex items-center text-xs text-[#48605E]">
                Showing {exploreItems.length} available plots (select 3+ to compare)
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {exploreItems.map((item) => {
              const selected = (item.kind === 'plot' ? plotIds : villaIds).includes(item.id);
              return (
                <article
                  key={item.id}
                  className={`property-card flex flex-col justify-between transition ${
                    selected ? 'ring-2 ring-[#0E8C84]' : ''
                  }`}
                >
                  <div>
                    <div className="property-image">
                      <img src={item.image} alt={item.name} loading="lazy" />
                      <span className="property-type">
                        {item.kind === 'plot' ? 'AVAILABLE PLOT' : item.construction?.toUpperCase()}
                      </span>
                    </div>
                    <div className="property-content">
                      <div className="property-top">
                        <span>
                          <MapPin size={13} /> {item.locality}, {item.district}
                        </span>
                        <span className="availability available">
                          <i /> {item.status}
                        </span>
                      </div>
                      <h3 className="property-title">{item.name}</h3>
                      <div className="property-meta">
                        <span>{item.area.toLocaleString('en-IN')} sq ft</span>
                        {item.kind === 'plot' ? (
                          <span>{item.facing} facing</span>
                        ) : (
                          <>
                            <span>{item.bedrooms} Bed</span>
                            <span>{item.bathrooms ?? '—'} Bath</span>
                            {item.builtUpArea && <span>{item.builtUpArea.toLocaleString('en-IN')} built-up</span>}
                          </>
                        )}
                      </div>
                      {item.kind === 'villa' && item.amenities?.length ? (
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {item.amenities.slice(0, 3).map((a) => (
                            <span
                              key={a}
                              className="rounded-full bg-[#EAF4F2] px-2 py-0.5 text-[10px] font-medium text-[#0E8C84]"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <div className="property-bottom">
                        <b>{money(item.price)}</b>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item)}
                          className={`!rounded-xl !px-3.5 !py-2 text-xs font-semibold transition ${
                            selected
                              ? '!bg-[#0E8C84] !text-white'
                              : 'border border-[#0E8C84] !bg-[#EAF4F2] !text-[#0E8C84] hover:!bg-[#0E8C84] hover:!text-white'
                          }`}
                        >
                          {selected ? (
                            <span className="inline-flex items-center gap-1">
                              <Check size={13} /> Added to Compare
                            </span>
                          ) : (
                            'Add to Compare'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Section (Active when 1+ properties selected) */}
      {selectedProperties.length > 0 && (
        <>
          {/* Table Options Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CFE3E0] bg-white px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-4">
              <label className="check-label !mb-0 text-xs font-semibold text-[#152423]">
                <input
                  type="checkbox"
                  checked={showOnlyDiff}
                  onChange={(e) => setShowOnlyDiff(e.target.checked)}
                />
                Show Only Differences
              </label>
              <label className="check-label !mb-0 text-xs font-semibold text-[#152423]">
                <input
                  type="checkbox"
                  checked={highlightBest}
                  onChange={(e) => setHighlightBest(e.target.checked)}
                />
                Highlight Best Values
              </label>
            </div>
            <span className="text-xs text-[#48605E]">
              Scroll horizontally when comparing 3+ {category}s
            </span>
          </div>

          {/* Responsive Sticky Side-by-Side Comparison Table */}
          <div className="overflow-x-auto rounded-3xl border border-[#CFE3E0] bg-white shadow-sm">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#CFE3E0] bg-[#EAF4F2]/75">
                  <th className="sticky left-0 z-10 w-56 bg-[#EAF4F2] px-4 py-4 font-bold uppercase tracking-wider text-[#384F4D]">
                    {category === 'plot' ? 'Plot Parameter' : 'Villa Parameter'}
                  </th>
                  {selectedProperties.map((prop) => {
                    const saved = favorites.includes(prop.id);
                    const recScore = recommendation?.scores.find((s) => s.id === prop.id);
                    return (
                      <th key={prop.id} className="min-w-[240px] px-4 py-4 align-top">
                        <div className="space-y-2.5">
                          <div className="relative h-32 overflow-hidden rounded-2xl border border-[#CFE3E0]">
                            <img
                              src={prop.image}
                              alt={prop.name}
                              className="h-full w-full object-cover"
                            />
                            {recScore && (
                              <span className="absolute left-2 top-2 rounded-full bg-[#094A46]/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                {recScore.matchScore}% Match
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-[#152423]">{prop.name}</div>
                            <div className="text-[11px] font-medium text-[#48605E]">
                              {money(prop.price)} · {prop.locality}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewProperty(prop)}
                              className="rounded-lg border border-[#CFE3E0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E8C84] hover:border-[#0E8C84]"
                            >
                              View Property
                            </button>
                            <button
                              type="button"
                              onClick={() => onSaveFavorite(prop)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#CFE3E0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#152423]"
                            >
                              <Heart size={11} fill={saved ? 'currentColor' : 'none'} />
                              {saved ? 'Saved' : 'Save Property'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedMapId(prop.id);
                                document.getElementById('compare-routes-map')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="rounded-lg border border-[#CFE3E0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#152423]"
                            >
                              View Location
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFocusedMapId(prop.id);
                                void runCompareRoutes();
                              }}
                              className="rounded-lg border border-[#CFE3E0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E8C84]"
                            >
                              Get Directions
                            </button>
                            <button
                              type="button"
                              disabled={prop.status !== 'Available'}
                              onClick={() => onScheduleVisit(prop)}
                              className="rounded-lg bg-[#0E8C84] px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              Schedule Property Visit
                            </button>
                            <button
                              type="button"
                              onClick={() => onViewProperty(prop)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#CFE3E0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2B010B]"
                            >
                              <Phone size={10} /> Contact Seller
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompare(prop)}
                              className="rounded-lg border border-[#F2C9C4] bg-[#FFF5F4] px-2.5 py-1 text-[11px] font-semibold text-[#C6422F]"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const bestId =
                    highlightBest && selectedProperties.length > 1 && row.best
                      ? row.best(selectedProperties)
                      : null;
                  return (
                    <tr key={row.key} className="border-b border-[#CFE3E0]/55 hover:bg-[#EAF4F2]/25">
                      <th className="sticky left-0 z-10 bg-white px-4 py-3 font-semibold text-[#384F4D]">
                        {row.label}
                      </th>
                      {selectedProperties.map((prop) => {
                        const val = row.value(prop);
                        const isBest = bestId === prop.id;
                        return (
                          <td
                            key={prop.id}
                            className={`px-4 py-3 ${
                              isBest ? 'bg-[#EAF4F2]/60 font-semibold text-[#0A6B65]' : 'text-[#152423]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              {val}
                              {isBest && (
                                <span className="rounded-full bg-[#0E8C84] px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                                  Favourable
                                </span>
                              )}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Price Comparison Chart & AI Recommendation */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Price & Budget Comparison Chart */}
            <div className="rounded-3xl border border-[#CFE3E0] bg-white p-6 shadow-sm lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E8C84]">
                <BarChart3 size={15} /> Budget &amp; Price Comparison Chart
              </div>
              <h3 className="mt-1 text-lg font-semibold text-[#152423]">
                Total Price vs Unit Rate
              </h3>
              <div className="mt-5 space-y-4">
                {selectedProperties.map((prop) => {
                  const pct = Math.max(12, Math.round((prop.price / maxPrice) * 100));
                  const rec = recommendation?.scores.find((s) => s.id === prop.id);
                  return (
                    <div key={prop.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#152423]">
                        <span>{prop.name}</span>
                        <span>{money(prop.price)}</span>
                      </div>
                      <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#EAF4F2]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0E8C84] to-[#E85D4A] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[#48605E]">
                        <span>
                          {prop.kind === 'plot'
                            ? `₹${pricePerSqYard(prop).toLocaleString('en-IN')}/sq yd`
                            : `₹${pricePerSqFt(prop).toLocaleString('en-IN')}/sq ft`}
                        </span>
                        <span>Connectivity: {prop.connectivityScore ?? '—'}/100</span>
                        {rec && <span>AI Score: {rec.matchScore}%</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Property Recommendation Panel */}
            <div className="rounded-3xl border border-[#094A46]/25 bg-[#094A46] p-6 text-white shadow-sm lg:col-span-7">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#CFE3E0]">
                    <Sparkles size={13} className="text-[#E85D4A]" /> AI Property Recommendation
                  </span>
                  <h3 className="mt-1 text-xl font-semibold text-white">
                    {loadingRec
                      ? 'Scoring selected properties…'
                      : recommendation
                      ? `Recommended: ${recommendation.recommendedName}`
                      : 'Select properties to analyze'}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Recommendation priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as typeof priority)}
                    className="!min-h-0 !w-auto rounded-lg border border-white/25 bg-white/10 !px-3 !py-1.5 text-xs font-semibold text-white"
                  >
                    <option value="balanced" className="text-[#152423]">Balanced Priority</option>
                    <option value="budget" className="text-[#152423]">Best Budget</option>
                    <option value="connectivity" className="text-[#152423]">Best Connectivity</option>
                    <option value="amenities" className="text-[#152423]">Best Amenities</option>
                    <option value="investment" className="text-[#152423]">Investment Signal</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Max budget (₹)"
                    value={budgetTarget}
                    onChange={(e) => setBudgetTarget(e.target.value)}
                    className="!min-h-0 !w-36 rounded-lg border border-white/25 bg-white/10 !px-3 !py-1.5 text-xs text-white placeholder:text-[#CFE3E0]"
                  />
                </div>
              </div>

              {recommendation && (
                <>
                  <p className="mt-3 text-xs leading-relaxed text-[#EAF4F2]">
                    {recommendation.explanation}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl bg-white/10 p-3 text-xs">
                      <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                        Best Budget
                      </span>
                      <strong className="mt-1 block font-semibold">{recommendation.bestBudgetName}</strong>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 text-xs">
                      <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                        Best Connectivity
                      </span>
                      <strong className="mt-1 block font-semibold">{recommendation.bestConnectivityName}</strong>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 text-xs">
                      <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                        Best Amenities
                      </span>
                      <strong className="mt-1 block font-semibold">{recommendation.bestAmenitiesName}</strong>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-3 text-xs">
                      <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                        Best Value for Money
                      </span>
                      <strong className="mt-1 block font-semibold">{recommendation.bestValueName}</strong>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] text-[#CFE3E0]/90">
                    <Award size={12} className="mr-1 inline text-[#E85D4A]" />
                    {recommendation.disclaimer}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Route, Distance & Connectivity Map Comparison */}
          <div
            id="compare-routes-map"
            className="space-y-5 rounded-3xl border border-[#CFE3E0] bg-white p-6 shadow-sm"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-[#CFE3E0] pb-4 lg:flex-row lg:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0E8C84]">
                  <Route size={13} /> Route, Distance &amp; Neighbourhood Connectivity
                </span>
                <h3 className="mt-1 text-xl font-semibold text-[#152423]">
                  Compare Travel Time, Directions &amp; Nearby Hubs
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={originInput}
                  onChange={(e) => {
                    setOriginInput(e.target.value);
                    setOriginCoords(null);
                  }}
                  aria-label="Starting location"
                  placeholder="Enter starting point (e.g. HITEC City)"
                  className="!min-h-0 !w-60"
                />
                <button
                  type="button"
                  onClick={requestCurrentLocation}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3E0] bg-[#EAF4F2] px-3.5 py-2 text-xs font-semibold text-[#0E8C84] hover:border-[#0E8C84]"
                >
                  <Crosshair size={14} /> Use My Location
                </button>
                <button
                  type="button"
                  disabled={loadingRoutes}
                  onClick={() => void runCompareRoutes()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E8C84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E85D4A]"
                >
                  <Navigation size={14} />
                  {loadingRoutes ? 'Calculating Routes…' : 'Compare Routes'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Interactive Map & Pin Selector */}
              <div className="space-y-3 lg:col-span-5">
                <div className="flex flex-wrap gap-1.5">
                  {selectedProperties.map((prop) => (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => setFocusedMapId(prop.id)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        focusedProp?.id === prop.id
                          ? 'bg-[#0E8C84] text-white'
                          : 'border border-[#CFE3E0] bg-[#EAF4F2] text-[#152423]'
                      }`}
                    >
                      {prop.name}
                    </button>
                  ))}
                </div>

                {focusedProp?.coordinates && (
                  <div className="overflow-hidden rounded-2xl border border-[#CFE3E0]">
                    <iframe
                      title={`Map location for ${focusedProp.name}`}
                      loading="lazy"
                      className="h-64 w-full border-0"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                        focusedProp.coordinates.lng - 0.02
                      },${focusedProp.coordinates.lat - 0.02},${
                        focusedProp.coordinates.lng + 0.02
                      },${focusedProp.coordinates.lat + 0.02}&layer=mapnik&marker=${
                        focusedProp.coordinates.lat
                      },${focusedProp.coordinates.lng}`}
                    />
                    <div className="flex items-center justify-between bg-[#EAF4F2]/75 px-3.5 py-2 text-xs text-[#152423]">
                      <span>
                        <MapPin size={12} className="mr-1 inline text-[#0E8C84]" />
                        {focusedProp.name} ({focusedProp.coordinates.lat.toFixed(4)},{' '}
                        {focusedProp.coordinates.lng.toFixed(4)})
                      </span>
                      <a
                        href={`https://www.openstreetmap.org/directions?from=${encodeURIComponent(
                          routeReport?.origin
                            ? `${routeReport.origin.lat},${routeReport.origin.lng}`
                            : originInput
                        )}&to=${focusedProp.coordinates.lat},${focusedProp.coordinates.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0E8C84] hover:underline"
                      >
                        Directions <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Route Results & Nearby Amenities Table */}
              <div className="space-y-4 lg:col-span-7">
                {routeReport ? (
                  <>
                    <div className="text-xs text-[#48605E]">
                      Origin: <strong className="text-[#152423]">{routeReport.origin.label}</strong> ·{' '}
                      {routeReport.note}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {routeReport.routes.map((rt) => (
                        <div
                          key={rt.propertyId}
                          className="rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2]/40 p-4 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <strong className="text-sm text-[#152423]">{rt.name}</strong>
                            <span className="rounded-full bg-[#0E8C84] px-2.5 py-0.5 text-[11px] font-bold text-white">
                              {rt.distanceKm} km · ~{rt.estimatedMinutes} min
                            </span>
                          </div>
                          <p className="mt-1.5 text-[#384F4D]">{rt.primaryRouteSummary}</p>
                          <p className="mt-0.5 text-[#48605E]">Alt: {rt.alternativeRouteSummary}</p>
                          <p className="mt-1 text-[#48605E]">Road: {rt.roadConnectivity}</p>
                          <div className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 border-t border-[#CFE3E0] pt-2 text-[11px]">
                            <span>Schools: {na(rt.nearby.schools)}</span>
                            <span>Hospitals: {na(rt.nearby.hospitals)}</span>
                            <span>Metro: {na(rt.nearby.metro)}</span>
                            <span>Bus: {na(rt.nearby.busStops)}</span>
                            <span>Malls: {na(rt.nearby.malls)}</span>
                            <span>IT Parks: {na(rt.nearby.itParks)}</span>
                            <span>Railway: {na(rt.nearby.railway)}</span>
                            <span>Airport: {na(rt.nearby.airport)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {selectedProperties.map((prop) => (
                      <div
                        key={prop.id}
                        className="rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2]/35 p-4 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-sm text-[#152423]">{prop.name}</strong>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#0E8C84]">
                            Score {prop.connectivityScore ?? '—'}/100
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-[#48605E]">
                          <span>Schools: {na(prop.nearby?.schools)}</span>
                          <span>Hospitals: {na(prop.nearby?.hospitals)}</span>
                          <span>Metro: {na(prop.nearby?.metro)}</span>
                          <span>Bus: {na(prop.nearby?.busStops)}</span>
                          <span>Malls: {na(prop.nearby?.malls)}</span>
                          <span>IT Parks: {na(prop.nearby?.itParks)}</span>
                          <span>Railway: {na(prop.nearby?.railway)}</span>
                          <span>Airport: {na(prop.nearby?.airport)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Saved Comparisons List */}
          {savedSnapshots.length > 0 && (
            <div className="rounded-2xl border border-[#CFE3E0] bg-white p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E8C84]">
                <Layers size={14} /> Saved Comparisons
              </div>
              <div className="flex flex-wrap gap-2">
                {savedSnapshots.map((snap) => (
                  <button
                    key={snap.id}
                    type="button"
                    onClick={() => {
                      setCategory(snap.category);
                      if (snap.category === 'plot') setPlotIds(snap.propertyIds);
                      else setVillaIds(snap.propertyIds);
                      tell(`Loaded "${snap.name}".`);
                    }}
                    className="rounded-xl border border-[#CFE3E0] bg-[#EAF4F2]/60 px-3 py-1.5 text-xs font-medium text-[#152423] hover:border-[#0E8C84]"
                  >
                    {snap.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
