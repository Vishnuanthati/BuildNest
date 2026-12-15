'use client';

import { useEffect, useState } from 'react';
import {
  Compass,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import ListingEvidence from './listing-evidence';
import { Listing } from '@/lib/data';
import { configured } from '@/lib/supabase-browser';

type Property = Omit<Listing, 'kind' | 'sample'> & {
  kind: string;
  sample: boolean;
  purpose?: 'Buy' | 'Rent';
  builder?: string;
  amenities?: string[];
  parking?: number;
  taxes?: number;
  maintenance?: number;
  commute?: number;
  essentials?: string;
  floorPlan?: string;
  tour?: string;
  video?: string;
  verificationDate?: string;
  verificationSource?: string;
};

const discoveryExtraListings: Property[] = [
  {
    id: 'sample-apartment',
    name: 'Courtyard Apartments',
    kind: 'apartment',
    purpose: 'Rent',
    district: 'Rangareddy',
    locality: 'Kondapur',
    area: 1250,
    bedrooms: 2,
    price: 32000,
    maintenance: 2500,
    commute: 25,
    amenities: ['Lift', 'Parking', 'Landscaped podium'],
    essentials: 'Sample locality with a school and grocery store.',
    image: '/images/home/apartments.jpg',
    sample: true,
    status: 'Available',
    width: 0,
    depth: 0,
    facing: 'East',
    highlights: ['2 BHK sunlit corner', '25 min IT corridor', 'Covered parking'],
    description: 'Fictional rental for discovery with balcony courtyard views and lift access.',
  },
  {
    id: 'sample-office',
    name: 'Studio Office',
    kind: 'office',
    purpose: 'Rent',
    district: 'Hyderabad',
    locality: 'Begumpet',
    area: 860,
    price: 48000,
    maintenance: 3400,
    commute: 18,
    amenities: ['Lift', 'Power backup', 'Metro link'],
    essentials: 'Sample locality near a transit stop.',
    image: '/images/home/commercial.jpg',
    sample: true,
    status: 'Available',
    width: 0,
    depth: 0,
    facing: 'North',
    highlights: ['Metro walk 5 min', '100% power backup', 'Acoustic glazing'],
    description: 'Fictional commercial studio workspace in central Hyderabad for discovery.',
  },
  {
    id: 'sample-skyline-apt',
    name: 'Skyline Residences · 3 BHK',
    kind: 'apartment',
    purpose: 'Buy',
    district: 'Rangareddy',
    locality: 'Gachibowli',
    area: 1920,
    bedrooms: 3,
    price: 12400000,
    maintenance: 4200,
    parking: 350000,
    taxes: 620000,
    commute: 15,
    amenities: ['Clubhouse', 'Solar water', 'EV charging', 'Lift'],
    essentials: 'Walkable to international schools, clinic, and botanical park.',
    image: '/images/home/interior-design.jpg',
    sample: true,
    status: 'Available',
    width: 0,
    depth: 0,
    facing: 'East',
    highlights: ['3 BHK corner unit', 'Travertine kitchen', 'EV bay included'],
    description: 'Fictional 3 BHK apartment listing with open-plan living and balcony terrace.',
  },
  {
    id: 'sample-banjara-shop',
    name: 'Banjara Retail Arcade · Shop 04',
    kind: 'shop',
    purpose: 'Buy',
    district: 'Hyderabad',
    locality: 'Banjara Hills',
    area: 1120,
    price: 16800000,
    maintenance: 5500,
    parking: 400000,
    taxes: 840000,
    commute: 12,
    amenities: ['High-street frontage', 'Visitor parking', 'Power backup'],
    essentials: 'High-footfall avenue retail corridor with café and banking neighbours.',
    image: '/images/home/commercial.jpg',
    sample: true,
    status: 'Available',
    width: 28,
    depth: 40,
    facing: 'North',
    highlights: ['Double-height facade', 'Main road visibility', 'Shaded colonnade'],
    description: 'Fictional boutique retail shop space designed for studio showrooms or cafes.',
  },
  {
    id: 'sample-fin-office',
    name: 'Financial District Workloft',
    kind: 'office',
    purpose: 'Buy',
    district: 'Rangareddy',
    locality: 'Nanakramguda',
    area: 2150,
    price: 19500000,
    maintenance: 6800,
    parking: 500000,
    taxes: 975000,
    commute: 10,
    amenities: ['Conference terrace', 'Lift', 'Power backup', 'EV charging'],
    essentials: 'Positioned inside the western IT & FinTech business district.',
    image: '/images/home/contemporary-design.jpg',
    sample: true,
    status: 'Reserved',
    width: 0,
    depth: 0,
    facing: 'West',
    highlights: ['Glass atrium floor', '3 reserved bays', '10 min commute'],
    description: 'Fictional studio-grade commercial floor plate for boutique architectural or tech teams.',
  },
  {
    id: 'sample-jubilee-apt',
    name: 'Veranda Suites · 2 BHK',
    kind: 'apartment',
    purpose: 'Rent',
    district: 'Hyderabad',
    locality: 'Jubilee Hills',
    area: 1480,
    bedrooms: 2,
    price: 46000,
    maintenance: 3200,
    commute: 20,
    amenities: ['Lift', 'Parking', 'Garden courtyard', 'Security'],
    essentials: 'Quiet tree-lined lane close to Jubilee Checkpost metro and parks.',
    image: '/images/home/sustainable-building.jpg',
    sample: true,
    status: 'Available',
    width: 0,
    depth: 0,
    facing: 'South',
    highlights: ['Timber sun louvers', 'Furnished terrace', '20 min commute'],
    description: 'Fictional boutique low-rise apartment rental with shaded veranda and greenery.',
  },
];

const DISCOVER_SHOWCASE = [
  {
    id: 'plots',
    badge: 'Telangana Plots',
    title: 'Compare Road Widths, Facings & Setbacks',
    caption: 'Explore corner and avenue plots across Rangareddy, Sangareddy, and Karimnagar with buildability context.',
    video: '/videos/hero-exterior.mp4',
    poster: '/images/properties/plot-corner.jpg',
  },
  {
    id: 'villas',
    badge: 'Courtyard & Terrace Villas',
    title: 'Walk Through Ready & Upcoming Residences',
    caption: 'Filter by bedrooms, commute time, and construction stage before requesting an on-site walkthrough.',
    video: '/videos/hero-pool.mp4',
    poster: '/images/home/luxury-villa.jpg',
  },
  {
    id: 'urban',
    badge: 'Apartments & Workspaces',
    title: 'Buy or Rent Across Hyderabad Growth Corridors',
    caption: 'Inspect base price, maintenance, taxes, and neighbourhood essentials side by side.',
    video: '/videos/hero-interior.mp4',
    poster: '/images/home/apartments.jpg',
  },
];

const initial = {
  query: '',
  purpose: 'All',
  type: 'All',
  budget: '',
  beds: '',
  area: '',
  status: 'All',
  commute: '',
  amenity: '',
};
type Filters = typeof initial;
type Saved = { filters: Filters; prices: Record<string, string> };

const cost = (p: Property) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(p.price) + (p.purpose === 'Rent' ? ' / month' : '');

export default function Discovery({
  properties,
  onOpen,
  favorites,
  onSave,
  admin,
}: {
  admin: boolean;
  favorites: string[];
  onSave: (p: Listing) => void;
  properties: Listing[];
  onOpen: (p: Listing) => void;
}) {
  const [f, set] = useState(initial);
  const [compare, select] = useState<string[]>([]);
  const [saved, save] = useState<Saved | null>(null);
  const [telugu, translate] = useState(false);
  const [detail, open] = useState<string | null>(null);
  const [notice, notify] = useState('');
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  useEffect(() => {
    try {
      const value = localStorage.getItem('buildnest-search');
      if (value) save(JSON.parse(value));
    } catch {}
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const timer = setInterval(() => {
      setShowcaseIdx((prev) => (prev + 1) % DISCOVER_SHOWCASE.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  const items: Property[] = [
    ...properties.map((item) => ({
      ...item,
      purpose: 'Buy' as const,
      commute: item.district === 'Rangareddy' ? 22 : item.district === 'Hyderabad' ? 14 : 30,
      amenities: item.highlights ?? ['Access road', 'Boundary survey'],
    })),
    ...(!configured || !properties.some((item) => item.id === 'sample-apartment')
      ? discoveryExtraListings
      : []),
  ];

  const filtered = items.filter(
    (p) =>
      (p.name + ' ' + p.locality + ' ' + p.district + ' ' + p.kind)
        .toLowerCase()
        .includes(f.query.toLowerCase()) &&
      (f.purpose === 'All' || (p.purpose ?? 'Buy') === f.purpose) &&
      (f.type === 'All' || p.kind === f.type) &&
      (!f.budget || p.price <= +f.budget) &&
      (!f.beds || Number(p.bedrooms) >= +f.beds) &&
      (!f.area || p.area >= +f.area) &&
      (f.status === 'All' || p.status === f.status)
  );

  function reasons(p: Property) {
    return [
      f.commute && p.commute && p.commute <= +f.commute ? 'Within preferred commute' : '',
      f.amenity && p.amenities?.some((a) => a.toLowerCase().includes(f.amenity.toLowerCase()))
        ? 'Preferred amenity'
        : '',
      f.budget ? 'Within budget' : '',
    ].filter(Boolean);
  }
  filtered.sort((a, b) => reasons(b).length - reasons(a).length);

  const update = (key: keyof Filters, value: string) => set({ ...f, [key]: value });
  const selection = items.filter((p) => compare.includes(p.id));
  const p = items.find((p) => p.id === detail);
  const snapshot = Object.fromEntries(filtered.map((p) => [p.id, p.price + '-' + p.status]));
  const changes =
    saved && JSON.stringify(saved.filters) === JSON.stringify(f)
      ? filtered.filter((p) => saved.prices[p.id] !== snapshot[p.id])
      : [];

  const activeShowcase = DISCOVER_SHOWCASE[showcaseIdx];

  return (
    <section className="section page-section discover-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            <Compass size={14} /> TELANGANA PROPERTY DISCOVERY
          </span>
          <h1>{telugu ? 'ఆస్తుల అన్వేషణ' : 'Property discovery'}</h1>
          <p className="muted">
            Filter plots, villas, apartments, offices and retail spaces across Telangana, compare specifications side by side, and inspect cost breakdowns.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="tag">{filtered.length} matching properties</span>
          <button
            type="button"
            className="button secondary"
            onClick={() => translate(!telugu)}
          >
            {telugu ? 'English' : 'తెలుగు'}
          </button>
        </div>
      </div>

      {/* Left-aligned Inputs Sidebar + Right Animated Showcase & Photo Catalogue */}
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* LEFT COLUMN: All Input Fields Arranged Vertically */}
        <aside
          aria-label="Property discovery filters"
          className="rounded-2xl border border-[#CFE3E0] bg-white p-5 shadow-sm lg:sticky lg:top-[92px] lg:col-span-4"
        >
          <div className="mb-4 flex items-center justify-between border-b border-[#CFE3E0] pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4F2] text-[#0E8C84]">
                <Search size={16} />
              </span>
              <div>
                <h2 className="!m-0 !text-base !font-semibold text-[#152423]">
                  {telugu ? 'శోధన ఫిల్టర్లు' : 'Filter & Match'}
                </h2>
                <span className="text-[11px] text-[#48605E]">
                  Refine location, type, budget &amp; commute
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                set(initial);
                notify('Filters reset.');
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#0E8C84] transition hover:bg-[#EAF4F2] hover:text-[#E85D4A]"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-1">
            <label>
              {telugu ? 'ప్రాంతం లేదా ప్రాజెక్ట్' : 'Locality, district or project'}
              <input
                value={f.query}
                placeholder="e.g. Kokapet, Warangal, villa…"
                onChange={(e) => update('query', e.target.value)}
              />
            </label>

            <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {(
                [
                  ['purpose', telugu ? 'కొనుగోలు / అద్దె' : 'Buy or rent', ['All', 'Buy', 'Rent']],
                  [
                    'type',
                    telugu ? 'ఆస్తి రకం' : 'Property type',
                    ['All', 'plot', 'villa', 'apartment', 'office', 'shop'],
                  ],
                  [
                    'status',
                    telugu ? 'లభ్యత' : 'Availability',
                    ['All', 'Available', 'Reserved', 'Sold'],
                  ],
                ] as const
              ).map(([k, label, options]) => (
                <label key={k}>
                  {label}
                  <select value={f[k]} onChange={(e) => update(k, e.target.value)}>
                    {options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              ))}

              {(
                [
                  ['budget', telugu ? 'గరిష్ఠ ధర' : 'Maximum price or monthly rent (₹)'],
                  ['area', 'Minimum area (sq ft)'],
                  ['beds', 'Minimum bedrooms'],
                  ['commute', 'Preferred commute (minutes)'],
                ] as const
              ).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <input
                    type="number"
                    min="0"
                    placeholder="Any"
                    value={f[k]}
                    onChange={(e) => update(k, e.target.value)}
                  />
                </label>
              ))}
            </div>

            <label>
              Preferred amenity
              <input
                value={f.amenity}
                placeholder="e.g. Pool, Lift, Corner, EV"
                onChange={(e) => update('amenity', e.target.value)}
              />
            </label>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#CFE3E0] pt-4">
            <button
              type="button"
              className="button secondary w-full"
              onClick={() => {
                const s = { filters: f, prices: snapshot };
                try {
                  localStorage.setItem('buildnest-search', JSON.stringify(s));
                  save(s);
                  notify('Search saved on this device.');
                } catch {
                  notify('Browser storage is unavailable.');
                }
              }}
            >
              Save search on device
            </button>
            {saved && (
              <button
                type="button"
                className="text-button justify-center"
                onClick={() => set(saved.filters)}
              >
                Load saved search
              </button>
            )}
          </div>

          {(notice || changes.length > 0) && (
            <p className="mt-2 text-xs text-[#0E8C84]" role="status">
              {notice} {changes.length > 0 && `${changes.length} new or changed matches since saving.`}
            </p>
          )}
        </aside>

        {/* RIGHT COLUMN: Animated Video/Image Hero + Comparison + Rich Real-Image Cards */}
        <div className="space-y-6 lg:col-span-8">
          {/* Animated Architectural Video & Visual Showcase */}
          <div className="relative overflow-hidden rounded-3xl border border-[#CFE3E0] bg-[#094A46] text-white shadow-[0_22px_50px_rgba(14,140,132,0.16)]">
            <div className="relative h-[260px] w-full overflow-hidden sm:h-[310px]">
              <video
                key={activeShowcase.video}
                src={activeShowcase.video}
                poster={activeShowcase.poster}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="discover-kenburns h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#072B29] via-[#072B29]/45 to-transparent"
              />
              <div className="absolute left-5 right-5 top-5 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#094A46]/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#EAF4F2] backdrop-blur-md">
                  <Sparkles size={12} className="text-[#E85D4A]" />
                  {activeShowcase.badge}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-[#EAF4F2] backdrop-blur-md">
                  <Play size={11} className="fill-current text-[#E85D4A]" />
                  Live Visual Preview
                </span>
              </div>

              <div className="absolute bottom-5 left-5 right-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="max-w-xl">
                  <h2 className="!m-0 !text-2xl !font-semibold !tracking-tight text-white sm:!text-[26px]">
                    {activeShowcase.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#CFE3E0] sm:text-sm">
                    {activeShowcase.caption}
                  </p>
                </div>

                <div className="flex shrink-0 gap-1.5">
                  {DISCOVER_SHOWCASE.map((sc, idx) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setShowcaseIdx(idx)}
                      aria-label={`Preview ${sc.badge}`}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                        idx === showcaseIdx
                          ? 'bg-[#E85D4A] text-white shadow-sm'
                          : 'border border-white/25 bg-white/10 text-[#EAF4F2] hover:bg-white/20'
                      }`}
                    >
                      0{idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {selection.length > 1 && (
            <div className="comparison-table">
              <h2>Compare properties</h2>
              <table>
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Price</th>
                    <th>Area</th>
                    <th>Bedrooms</th>
                    <th>Availability</th>
                  </tr>
                </thead>
                <tbody>
                  {selection.map((item) => (
                    <tr key={item.id}>
                      <th>{item.name}</th>
                      <td>{cost(item)}</td>
                      <td>{item.area} sq ft</td>
                      <td>{item.bedrooms ?? '—'}</td>
                      <td>{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#48605E]">
            <p className="!m-0 font-semibold text-[#152423]">{filtered.length} matching properties</p>
            <span>Select 2+ properties to compare side by side</span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {filtered.map((item) => {
              const linkedListing = properties.find((entry) => entry.id === item.id);
              const isSaved = favorites.includes(item.id);
              return (
                <article className="property-card flex flex-col justify-between" key={item.id}>
                  <div>
                    <div className="property-image">
                      <button
                        type="button"
                        className="image-open"
                        onClick={() => open(item.id)}
                        aria-label={`Inspect ${item.name}`}
                      >
                        <img
                          src={item.image}
                          alt={`${item.name} in ${item.locality}, ${item.district}`}
                          loading="lazy"
                        />
                      </button>
                      <span className="property-type">
                        {item.kind.toUpperCase()} · {(item.purpose ?? 'Buy').toUpperCase()}
                      </span>
                      {linkedListing && (
                        <button
                          type="button"
                          className={isSaved ? 'save-button saved' : 'save-button'}
                          onClick={() => onSave(linkedListing)}
                          aria-label={`${isSaved ? 'Remove from shortlist' : 'Shortlist'} ${item.name}`}
                        >
                          <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                      )}
                      <span className="sample-label">
                        {item.sample ? 'Fictional sample' : 'Verified'}
                      </span>
                    </div>

                    <div className="property-content">
                      <div className="property-top">
                        <span>
                          <MapPin size={13} />
                          {item.locality}, {item.district}
                        </span>
                        <span className={`availability ${item.status.toLowerCase()}`}>
                          <i />
                          {item.status}
                        </span>
                      </div>

                      <h3 className="property-title !mb-2">{item.name}</h3>
                      <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-[#48605E]">
                        {item.description}
                      </p>

                      <div className="property-meta">
                        <span>
                          <Maximize2 size={14} />
                          {item.area.toLocaleString()} sq ft
                        </span>
                        {item.bedrooms ? (
                          <span>{item.bedrooms} bedrooms</span>
                        ) : item.width && item.depth ? (
                          <span>
                            <Layers size={14} />
                            {item.width} × {item.depth} ft
                          </span>
                        ) : (
                          <span>{item.facing} facing</span>
                        )}
                        {item.roadWidthFt && <span>{item.roadWidthFt} ft road</span>}
                      </div>

                      {(item.highlights?.length || reasons(item).length > 0) && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {(item.highlights ?? []).slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-[#CFE3E0] bg-[#EAF4F2] px-2.5 py-0.5 text-[11px] font-medium text-[#0E8C84]"
                            >
                              {tag}
                            </span>
                          ))}
                          {reasons(item).map((reason) => (
                            <span
                              key={reason}
                              className="rounded-full bg-[#2B010B] px-2.5 py-0.5 text-[11px] font-medium text-white"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="property-bottom">
                        <b>{cost(item)}</b>
                        <button type="button" onClick={() => open(item.id)}>
                          View cost and locality details
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#CFE3E0]/70 pt-3">
                        <label className="check-label !mb-0 text-xs font-medium text-[#152423]">
                          <input
                            type="checkbox"
                            checked={compare.includes(item.id)}
                            onChange={(e) =>
                              select(
                                e.target.checked
                                  ? [...compare, item.id]
                                  : compare.filter((id) => id !== item.id)
                              )
                            }
                          />
                          Compare
                        </label>
                        {linkedListing && (
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => onSave(linkedListing)}
                          >
                            {isSaved ? 'Remove from shortlist' : 'Shortlist'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {p && (
        <div className="modal-backdrop">
          <section className="modal detail-body" role="dialog" aria-label="Property information">
            <button
              className="close-modal"
              aria-label="Close"
              onClick={() => open(null)}
            >
              ×
            </button>
            <h2>{p.name}</h2>
            <div>
              {p.image && (
                <img
                  src={p.image}
                  alt={p.name}
                  className="mb-3 w-full rounded-xl object-cover"
                  style={{ maxHeight: 220 }}
                />
              )}
              {p.floorPlan?.startsWith('https://') && (
                <a href={p.floorPlan}>View floor plan</a>
              )}{' '}
              {p.tour?.startsWith('https://') && <a href={p.tour}>Open 360° tour</a>}
            </div>
            <p>
              {p.locality}, {p.district} · {p.status}
            </p>
            <p>Base price {cost(p)}</p>
            <p>
              Parking ₹{p.parking ?? '—'} · Taxes ₹{p.taxes ?? '—'} · Maintenance ₹
              {p.maintenance ?? '—'} / month
            </p>
            <p>
              {p.purpose === 'Rent'
                ? 'Monthly rent plus disclosed maintenance'
                : 'Price plus disclosed taxes and parking'}{' '}
              · ₹
              {(
                p.price +
                (p.purpose === 'Rent'
                  ? p.maintenance ?? 0
                  : (p.parking ?? 0) + (p.taxes ?? 0))
              ).toLocaleString('en-IN')}
              . Unlisted charges require confirmation.
            </p>
            <p>
              {p.amenities?.join(' · ') || 'Amenities pending'} · Builder{' '}
              {p.builder ?? 'pending'}
            </p>
            <p>
              {p.essentials ?? 'Neighbourhood information pending'}{' '}
              {p.commute && ' · Illustrative commute ' + p.commute + ' min'}
            </p>
            <ListingEvidence key={p.id} id={p.id} admin={admin} />
            {p.video?.startsWith('https://') && (
              <video controls src={p.video} style={{ width: '100%' }} />
            )}
            {properties.some((item) => item.id === p.id) && (
              <button
                className="button primary"
                onClick={() => {
                  open(null);
                  onOpen(properties.find((item) => item.id === p.id)!);
                }}
              >
                Open listing and enquire
              </button>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
