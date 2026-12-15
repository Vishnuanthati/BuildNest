'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Compass, Layers, Sparkles } from 'lucide-react';

interface HeroStage {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  metric1Label: string;
  metric1Value: string;
  metric2Label: string;
  metric2Value: string;
  align: 'left' | 'right';
  image: string;
  video: string;
  imageAlt: string;
}

const HERO_STAGES: HeroStage[] = [
  {
    id: 'exterior',
    label: 'Exterior',
    eyebrow: 'AI REAL ESTATE & ARCHITECTURE',
    title: 'From Dream Spaces to Real Structures.',
    description:
      'Discover properties, generate architectural concepts and manage your entire construction journey from one intelligent platform.',
    metric1Label: 'Sample Site',
    metric1Value: '40 × 50 ft',
    metric2Label: 'Platform Mode',
    metric2Value: '3D + AI Planning',
    align: 'left',
    image: '/images/home/contemporary-design.jpg',
    video: '/videos/hero-exterior.mp4',
    imageAlt: 'Modern two-storey cantilevered concrete and timber luxury villa with reflecting pool',
  },
  {
    id: 'structure',
    label: 'Structure',
    eyebrow: 'STRUCTURAL CUTAWAY',
    title: 'Clarity Across Every Structural Layer.',
    description:
      'Inspect slab spans, column grids and spatial envelopes before committing to site excavation or material orders.',
    metric1Label: 'Frame Concept',
    metric1Value: 'G + 1 Reinforced',
    metric2Label: 'Status',
    metric2Value: 'Preliminary Model',
    align: 'left',
    image: '/images/home/construction-project.jpg',
    video: '/videos/hero-structure.mp4',
    imageAlt: 'Two-storey reinforced concrete and steel structural building frame',
  },
  {
    id: 'interior',
    label: 'Kitchen & Living',
    eyebrow: 'INTERIOR SPATIAL FLOW',
    title: 'Modern Marketing. Engineered Living.',
    description:
      'Experience open-plan living pavilions, travertine kitchen islands and climate-matched interior finishes in real time.',
    metric1Label: 'Living Zone',
    metric1Value: 'Open Pavilion',
    metric2Label: 'Finishes',
    metric2Value: 'Climate Matched',
    align: 'left',
    image: '/images/home/interior-design.jpg',
    video: '/videos/hero-interior.mp4',
    imageAlt: 'Open-plan luxury living room and travertine waterfall kitchen island with walnut cabinetry',
  },
  {
    id: 'sanctuary',
    label: 'Suite & Bath',
    eyebrow: 'PRIVATE SANCTUARY',
    title: 'Your Private Sanctuary Awaits.',
    description:
      'Transition seamlessly from architectural shell to serene master suites, warm walnut joinery and sunlit spa bathrooms.',
    metric1Label: 'Upper Level',
    metric1Value: 'Master + Spa',
    metric2Label: 'Review',
    metric2Value: 'Architect Ready',
    align: 'right',
    image: '/images/home/sustainable-building.jpg',
    video: '/videos/hero-sanctuary.mp4',
    imageAlt: 'Private architectural residence suite with timber sun louvers and stone courtyard',
  },
  {
    id: 'pool',
    label: 'Pool Deck',
    eyebrow: 'OUTDOOR INTEGRATION',
    title: 'Indoor Volume Meets Outdoor Living.',
    description:
      'Unite stepped teak timber decks, infinity water features, material planning and live construction progress tracking.',
    metric1Label: 'Outdoor Deck',
    metric1Value: 'Teak & Pool',
    metric2Label: 'Next Step',
    metric2Value: 'Start Planning',
    align: 'left',
    image: '/images/home/luxury-villa.jpg',
    video: '/videos/hero-pool.mp4',
    imageAlt: 'Modern luxury villa outdoor travertine pool deck and illuminated living pavilion at dusk',
  },
];

export default function HeroSection({
  onExploreGallery,
  onOpenConnect,
  onGoStudio,
  reducedMotion,
}: {
  onExploreGallery: () => void;
  onOpenConnect: () => void;
  onGoStudio?: () => void;
  reducedMotion: boolean;
}) {
  const containerRef = useRef<HTMLElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [stageIdx, setStageIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const clamped = Math.max(0, Math.min(1, -rect.top / scrollable));
      setProgressPct(Math.round(clamped * 100));
      const idx = Math.min(
        HERO_STAGES.length - 1,
        Math.floor(clamped * HERO_STAGES.length * 0.999)
      );
      setStageIdx(idx);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === stageIdx) {
        if (vid.paused) {
          vid.play().catch(() => {});
        }
      } else if (!vid.paused) {
        vid.pause();
      }
    });
  }, [stageIdx, reducedMotion]);

  function jumpToStage(idx: number) {
    const el = containerRef.current;
    if (!el) return;
    const targetProgress = idx / (HERO_STAGES.length - 1);
    if (reducedMotion) {
      setStageIdx(idx);
      setProgressPct(Math.round(targetProgress * 100));
      return;
    }
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetTop = el.offsetTop + scrollable * targetProgress;
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  }

  const active = HERO_STAGES[stageIdx];

  return (
    <section
      id="hero"
      ref={containerRef}
      aria-label="Full-Screen Real Estate Architectural Video Hero"
      className={`scroll-mt-[76px] relative w-full ${
        reducedMotion ? 'h-[calc(100vh-76px)] min-h-[580px]' : 'h-[420vh]'
      }`}
    >
      <div className="sticky top-[76px] h-[calc(100vh-76px)] min-h-[580px] w-full overflow-hidden bg-[#152423]">
        {/* Full-Screen Moving Architectural Video Background */}
        <div className="absolute inset-0">
          {HERO_STAGES.map((st, idx) => {
            const isActive = idx === stageIdx;
            if (reducedMotion) {
              return (
                <img
                  key={st.id}
                  src={st.image}
                  alt={st.imageAlt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              );
            }
            return (
              <video
                key={st.id}
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                src={st.video}
                poster={st.image}
                aria-label={st.imageAlt}
                autoPlay={idx === 0}
                muted
                loop
                playsInline
                preload={idx === 0 ? 'auto' : 'metadata'}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            );
          })}
        </div>

        {/* Subtle Architectural Scrims for Card & Control Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#152423]/55 via-[#152423]/10 to-[#152423]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#152423]/40 via-transparent to-transparent"
        />

        {/* Floating Frosted Hero Information Card */}
        <div
          className={`pointer-events-none absolute inset-x-4 bottom-14 z-20 mx-auto flex max-w-7xl transition-all duration-500 sm:inset-x-8 sm:bottom-14 ${
            active.align === 'right' ? 'justify-end' : 'justify-start'
          }`}
        >
          <div className="pointer-events-auto w-full max-w-[420px] rounded-3xl border border-[#CFE3E0] bg-[#EAF4F2]/88 p-5 text-[#152423] shadow-[0_22px_55px_rgba(21,36,35,0.28)] backdrop-blur-xl transition-all duration-300 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0E8C84]">
                <Sparkles size={12} className="text-[#E85D4A]" />
                {active.eyebrow}
              </span>
              <span className="rounded-full border border-[#CFE3E0] bg-[#CFE3E0]/75 px-2.5 py-0.5 text-[10px] font-semibold text-[#2B010B]">
                0{stageIdx + 1} / 0{HERO_STAGES.length}
              </span>
            </div>

            {stageIdx === 0 ? (
              <h1 className="mt-2.5 text-2xl font-semibold leading-[1.12] tracking-tight text-[#152423] sm:text-[32px]">
                {active.title}
              </h1>
            ) : (
              <h2 className="mt-2.5 text-2xl font-semibold leading-[1.14] tracking-tight text-[#152423] sm:text-[28px]">
                {active.title}
              </h2>
            )}

            <p className="mt-2.5 text-[13px] leading-relaxed text-[#384F4D] sm:text-sm">
              {active.description}
            </p>

            {/* Glass Metric Chips */}
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-[#CFE3E0] bg-white/80 px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#48605E]">
                  {active.metric1Label}
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#2B010B]">
                  {active.metric1Value}
                </div>
              </div>
              <div className="rounded-2xl border border-[#CFE3E0] bg-white/80 px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-[#48605E]">
                  {active.metric2Label}
                </div>
                <div className="mt-0.5 text-[13px] font-semibold text-[#2B010B]">
                  {active.metric2Value}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={onExploreGallery}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0E8C84] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#E85D4A] sm:text-[13px]"
              >
                Explore Properties
                <ArrowUpRight size={15} />
              </button>
              <button
                onClick={onOpenConnect}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D4A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2B010B] sm:text-[13px]"
              >
                <Compass size={15} />
                Start Construction
              </button>
              <Link
                href="/studio"
                onClick={(e) => {
                  if (onGoStudio) {
                    e.preventDefault();
                    onGoStudio();
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#2B010B]/20 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#2B010B] transition hover:border-[#E85D4A] hover:bg-[#2B010B] hover:text-white"
              >
                3D Studio
              </Link>
            </div>
          </div>
        </div>

        {/* Right Architectural Section Selector & Tour Progress Indicator */}
        <div className="absolute right-4 top-5 z-20 hidden flex-col items-end gap-2 sm:right-8 md:flex">
          <div className="rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2]/90 p-1.5 shadow-lg backdrop-blur-md">
            {HERO_STAGES.map((st, idx) => {
              const selected = idx === stageIdx;
              return (
                <button
                  key={st.id}
                  onClick={() => jumpToStage(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-1.5 text-left text-xs font-medium transition ${
                    selected
                      ? 'bg-[#0E8C84] font-semibold text-white shadow-xs'
                      : 'text-[#152423]/85 hover:bg-[#CFE3E0]/75 hover:text-[#0E8C84]'
                  }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      selected ? 'bg-[#E85D4A]' : 'bg-[#2B010B]/30'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <div className="rounded-full border border-[#CFE3E0] bg-[#2B010B]/92 px-3 py-1 text-[10px] font-semibold tracking-wider text-[#EAF4F2] backdrop-blur-md">
            {progressPct}% TOUR
          </div>
        </div>

        {/* Bottom-Center Scroll Cue */}
        <button
          onClick={() => jumpToStage(Math.min(HERO_STAGES.length - 1, stageIdx + 1))}
          className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#CFE3E0] bg-[#EAF4F2]/92 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#152423] shadow-sm backdrop-blur-md transition hover:border-[#0E8C84] hover:bg-[#0E8C84] hover:text-white"
        >
          <Layers size={12} className="text-[#E85D4A]" />
          <span>Scroll to Explore Architecture</span>
          <ChevronDown size={13} />
        </button>
      </div>
    </section>
  );
}
