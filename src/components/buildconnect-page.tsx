'use client';

import { useState } from 'react';
import {
  MapPin,
  Phone,
  Star,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import SecondaryNavBar from './secondary-nav-bar';

type BuildConnectCategoryId =
  | 'builders'
  | 'architects'
  | 'labourers'
  | 'interiors'
  | 'materials';

interface CategoryConfig {
  id: BuildConnectCategoryId;
  label: string;
  icon: React.ReactNode;
  subheadings: string[];
}

const CATEGORIES: CategoryConfig[] = [
  {
    id: 'builders',
    label: 'Builders & construction contractors',
    icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">🏗️</span>,
    subheadings: [
      'Residential builders',
      'Commercial builders',
      'Apartment contractors',
      'Villa contractors',
      'Turnkey contractors',
      'Renovation contractors',
      'Civil contractors',
      'Waterproofing contractors',
    ],
  },
  {
    id: 'architects',
    label: 'Architects & engineering professionals',
    icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">📐</span>,
    subheadings: [
      'Architects',
      'Structural engineers',
      'Civil engineers',
      'Landscape architects',
      'Surveyors',
      'Building consultants',
      '3D visualization experts',
    ],
  },
  {
    id: 'labourers',
    label: 'Labourers & skilled workers',
    icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">👷</span>,
    subheadings: [
      'Masons',
      'Bar benders',
      'Carpenters',
      'Electricians',
      'Plumbers',
      'Painters',
      'Tile workers',
      'Welders',
      'Shuttering workers',
      'General labourers',
      'Waterproofing workers',
    ],
  },
  {
    id: 'interiors',
    label: 'Interior designers & decorators',
    icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">🛋️</span>,
    subheadings: [
      'Residential interior designers',
      'Commercial interior designers',
      'Modular kitchen designers',
      'Furniture designers',
      'Lighting designers',
      'False ceiling specialists',
      'Home decorators',
      'Space planners',
    ],
  },
  {
    id: 'materials',
    label: 'Material suppliers & vendors',
    icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">🧱</span>,
    subheadings: [
      'Cement suppliers',
      'Steel suppliers',
      'Sand suppliers',
      'Brick suppliers',
      'Tile suppliers',
      'Granite & marble vendors',
      'Paint dealers',
      'Electrical vendors',
      'Plumbing suppliers',
      'Door & window vendors',
      'Hardware suppliers',
    ],
  },
];

export default function BuildConnectPage() {
  const [activeCategory, setActiveCategory] = useState<BuildConnectCategoryId>('builders');
  const currentCategory = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];
  const [selectedSubheading, setSelectedSubheading] = useState<string>(
    CATEGORIES[0].subheadings[0]
  );

  const handleCategoryChange = (id: string) => {
    const nextCat = CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
    setActiveCategory(nextCat.id);
    setSelectedSubheading(nextCat.subheadings[0]);
  };

  return (
    <section className="min-h-[80vh] bg-[#FAF7F0]">
      <div className="border-b border-[#E6DEC8] bg-white px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1400px]">
          <span className="inline-flex items-center rounded-full bg-[#FBF7EC] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#926C15]">
            Verified Construction Network · Telangana
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1C1710] sm:text-3xl">
            BuildConnect
          </h1>
          <p className="mt-1 text-sm text-[#6B5E48]">
            Connect with verified builders, architects, skilled workers, interior designers, and material vendors.
          </p>
        </div>
      </div>

      <SecondaryNavBar
        ariaLabel="BuildConnect Categories"
        variant="liquid-glass"
        tabs={CATEGORIES.map((c) => ({ id: c.id, label: c.label, icon: c.icon }))}
        activeId={activeCategory}
        onSelect={handleCategoryChange}
      />

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        {/* Left Sidebar with white background */}
        <aside className="w-full shrink-0 overflow-hidden rounded-2xl border border-[#E6DEC8] bg-white text-[#1C1710] shadow-sm lg:w-72">
          <div className="border-b border-[#E6DEC8] bg-[#FAF7F0] px-5 py-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#926C15]">
              {currentCategory.label}
            </span>
          </div>
          <nav aria-label={`${currentCategory.label} subcategories`} className="space-y-1 p-3">
            {currentCategory.subheadings.map((sub) => {
              const isSelected = sub === selectedSubheading;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubheading(sub)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    isSelected
                      ? 'bg-[#926C15] text-white shadow-sm'
                      : 'text-[#4A3F2D] hover:bg-[#FAF7F0] hover:text-[#1C1710]'
                  }`}
                >
                  <span>{sub}</span>
                  <ChevronRight size={14} className={isSelected ? 'opacity-100' : 'opacity-40'} />
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Directory Content */}
        <div className="flex-1 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-sm">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#926C15]">
                {currentCategory.label}
              </span>
              <h2 className="mt-1 text-xl font-bold text-[#1C1710]">{selectedSubheading}</h2>
            </div>
            <span className="rounded-full bg-[#FBF7EC] px-3.5 py-1.5 text-xs font-semibold text-[#926C15]">
              Hyderabad &amp; Telangana
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-sm transition hover:border-[#926C15]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#1C1710]">
                        {selectedSubheading} Partner #{idx}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[#6B5E48]">
                        <MapPin size={13} /> Jubilee Hills / Gachibowli, Hyderabad
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 size={12} /> Verified
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#6B5E48]">
                    Experienced {selectedSubheading.toLowerCase()} team available for residential &amp; commercial projects across Telangana.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#F0EAE0] pt-3">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#926C15]">
                    <Star size={13} className="fill-[#DBB42C] text-[#DBB42C]" /> 4.{7 + (idx % 3)} (24+ projects)
                  </span>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#926C15] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#7A5910]"
                  >
                    <Phone size={13} /> Request Quote
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
