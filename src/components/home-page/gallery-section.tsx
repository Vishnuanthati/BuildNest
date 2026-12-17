'use client';

import Link from 'next/link';
import { ArrowUpRight, Compass } from 'lucide-react';

interface GalleryItem {
  id: string;
  title: string;
  tag: string;
  description: string;
  overlayDetail: string;
  image: string;
  href: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'luxury-villas',
    title: 'Luxury Villas',
    tag: 'Signature Residences',
    description:
      'Courtyard residences with infinity pools, travertine terraces and indoor-outdoor living pavilions.',
    overlayDetail: 'Custom spatial massing & pool deck orientation',
    image: '/images/home/luxury-villa.jpg',
    href: '/villas',
  },
  {
    id: 'modern-apartments',
    title: 'Modern Apartments',
    tag: 'Multi-Family Living',
    description:
      'Boutique mid-rise apartment architecture with landscaped balconies and generous daylight shafts.',
    overlayDetail: 'Structural grid efficiency & acoustic glazing',
    image: '/images/home/apartments.jpg',
    href: '/discover',
  },
  {
    id: 'independent-houses',
    title: 'Independent Houses',
    tag: 'Ground-Up Homes',
    description:
      'Private two-storey homes tailored to urban plots with timber louvers and shaded verandas.',
    overlayDetail: 'Setback-checked concepts for 30×40 & 40×50 plots',
    image: '/images/home/independent-house.jpg',
    href: '/plots',
  },
  {
    id: 'commercial-buildings',
    title: 'Commercial Buildings',
    tag: 'Workspaces & Studios',
    description:
      'Refined contemporary office facades featuring geometric sun-breakers and double-height glass atriums.',
    overlayDetail: 'Flexible floor plates & MEP timeline forecasting',
    image: '/images/home/commercial.jpg',
    href: '/discover',
  },
  {
    id: 'interior-designs',
    title: 'Interior Designs',
    tag: 'Spatial & Finish Palettes',
    description:
      'Warm travertine islands, smoked walnut cabinetry and calm sunlit rooms crafted for daily living.',
    overlayDetail: 'Interactive wall, floor & lighting presets in Studio',
    image: '/images/home/interior-design.jpg',
    href: '/studio',
  },
  {
    id: 'architectural-floor-plans',
    title: 'Architectural Floor Plans',
    tag: '2D Precision Planning',
    description:
      'Dimensioned conceptual room plans balancing circulation, ventilation and functional zoning.',
    overlayDetail: 'Review preliminary 2D plans before architect sign-off',
    image: '/images/home/floor-plan.jpg',
    href: '/studio',
  },
  {
    id: 'construction-projects',
    title: 'Construction Projects',
    tag: 'Live Execution',
    description:
      'Structured RCC framing, formwork inspection, material tracking and milestone photo logs on site.',
    overlayDetail: 'Stage-by-stage schedule, crew & expense visibility',
    image: '/images/home/construction-project.jpg',
    href: '/studio',
  },
  {
    id: '3d-building-designs',
    title: '3D Building Designs',
    tag: 'Volumetric Visualization',
    description:
      'Cantilevered concrete, warm timber soffits and corner glazing explored interactively in 3D.',
    overlayDetail: 'Orbit, cutaway & daylight previews in Building Studio',
    image: '/images/home/contemporary-design.jpg',
    href: '/studio',
  },
];

export default function GallerySection({
  onNavigate,
}: {
  onNavigate?: (href: string) => void;
}) {
  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className="scroll-mt-[76px] border-y border-[#E6DEC8]/70 bg-white py-24 text-[#1C1710] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DBB42C]/45 bg-[#FFFDF5] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#926C15]">
              Architectural Showcase
            </span>
            <h2
              id="gallery-heading"
              className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-[#1C1710] sm:text-4xl lg:text-[44px]"
            >
              Explore Spaces, Plans &amp; Built Structures.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#6B5E48]">
            Hover over any card to inspect architectural context, or jump straight into interactive property discovery and 3D building planning.
          </p>
        </div>

        {/* Clean 4-Column Architectural Card Grid */}
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {GALLERY_ITEMS.map((item, idx) => (
            <article
              key={item.id}
              className="group relative flex h-[390px] flex-col justify-end overflow-hidden rounded-[1.75rem] border border-[#E6DEC8] bg-[#926C15] shadow-[0_18px_42px_rgba(146,108,21,0.14)] transition duration-500 hover:-translate-y-1.5"
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#5C410A]/92 via-[#5C410A]/38 to-transparent transition-opacity duration-300 group-hover:via-[#5C410A]/65" />

              {/* Top Tag */}
              <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
                <span className="rounded-full border border-[#FFE169]/35 bg-[#76550F]/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFFFFF] backdrop-blur-md">
                  0{idx + 1} · {item.tag}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FFE169]/35 bg-[#76550F]/80 text-[#FFE169] backdrop-blur-md transition group-hover:border-[#FAD643] group-hover:bg-[#DBB42C] group-hover:text-white">
                  <Compass size={14} />
                </span>
              </div>

              {/* Bottom Animated Text Overlay */}
              <div className="relative z-10 p-5">
                <h3 className="text-xl font-semibold tracking-tight text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#FFF6DC]">
                  {item.description}
                </p>

                <div className="mt-0 max-h-0 overflow-hidden opacity-0 transition-all duration-300 group-hover:mt-3 group-hover:max-h-24 group-hover:opacity-100">
                  <div className="rounded-xl border border-[#FFE169]/30 bg-[#76550F]/75 px-3 py-2 text-[11px] text-[#FFFFFF] backdrop-blur-md">
                    {item.overlayDetail}
                  </div>
                </div>

                <Link
                  href={item.href}
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(item.href);
                    }
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white transition group-hover:text-[#DBB42C]"
                >
                  <span>Explore Category</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
