'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Sparkles,
  CalendarRange,
  Calculator,
  HardHat,
  Activity,
  ArrowUpRight,
} from 'lucide-react';

const ABOUT_PILLARS = [
  {
    icon: MapPin,
    title: 'Property discovery & selection',
    text: 'Explore residential plots, villas and homes with clear spatial context before you commit.',
  },
  {
    icon: Sparkles,
    title: 'AI-powered architectural planning',
    text: 'Generate conceptual room layouts and massing studies matched to your plot geometry.',
  },
  {
    icon: CalendarRange,
    title: 'Construction planning & management',
    text: 'Organize phases, dependencies and key milestones in one connected workspace.',
  },
  {
    icon: Calculator,
    title: 'Budget & construction cost estimation',
    text: 'Evaluate indicative material, labour and execution costs early in the journey.',
  },
  {
    icon: HardHat,
    title: 'Builder & material selection',
    text: 'Match suitable contractors and climate-appropriate building materials to your location.',
  },
  {
    icon: Activity,
    title: 'Construction progress tracking',
    text: 'Monitor active stages, expenses, inspection notes and site photographs in real time.',
  },
];

export default function AboutSection({
  reducedMotion,
  onNavigate,
}: {
  reducedMotion: boolean;
  onNavigate?: (href: string) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(reducedMotion);
  const [morph, setMorph] = useState(68);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const checkVisible = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) {
        setVisible(true);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    io.observe(el);
    checkVisible();

    if (reducedMotion || manual) return () => io.disconnect();

    const onScroll = () => {
      checkVisible();
      const rect = el.getBoundingClientRect();
      const viewH = window.innerHeight;
      const raw = (viewH * 1.15 - rect.top) / (viewH * 0.85 + rect.height * 0.45);
      setMorph(Math.round(Math.max(0.15, Math.min(1, raw)) * 100));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [reducedMotion, manual]);

  const modelOpacity = morph / 100;

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-labelledby="about-heading"
      className="scroll-mt-[76px] relative overflow-hidden bg-[#EAF4F2] py-24 text-[#152423] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Split Left: Architectural Blueprint-to-Residence Visual */}
          <div
            className={`lg:col-span-6 transition-transform duration-500 ease-out ${
              visible ? 'translate-y-0' : 'translate-y-3'
            }`}
          >
            <div className="overflow-hidden rounded-[2rem] border border-[#CFE3E0] bg-[#0B5A55] p-6 shadow-[0_28px_65px_rgba(14,140,132,0.16)] sm:p-8">
              <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#CFE3E0]">
                    Blueprint to Reality
                  </span>
                  <p className="mt-0.5 text-xs text-[#EAF4F2]/80">
                    {morph < 45
                      ? 'Architectural Sketch & Dimension Grid'
                      : morph < 80
                      ? 'Spatial Synthesis & Material Layering'
                      : 'Completed Contemporary Structure'}
                  </p>
                </div>
                <span className="rounded-full bg-[#2B010B] px-3 py-1 text-xs font-semibold tabular-nums text-[#EAF4F2]">
                  {morph}%
                </span>
              </div>

              <div className="relative mt-5 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#094743]">
                {/* Architectural Blueprint Drawing */}
                <svg
                  viewBox="0 0 800 600"
                  className="h-full w-full"
                  aria-label="Architectural elevation sketch transitioning to rendered building"
                >
                  <defs>
                    <pattern id="about-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(207,227,224,0.18)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="800" height="600" fill="url(#about-grid)" />
                  <g stroke="#EAF4F2" strokeWidth="1.6" fill="none">
                    <line x1="110" y1="490" x2="690" y2="490" stroke="#E85D4A" strokeDasharray="5 4" />
                    <line x1="110" y1="130" x2="110" y2="490" stroke="#CFE3E0" strokeDasharray="4 4" />
                    <rect x="130" y="420" width="540" height="22" stroke="#CFE3E0" />
                    <rect x="155" y="295" width="460" height="125" />
                    <line x1="340" y1="295" x2="340" y2="420" />
                    <line x1="490" y1="295" x2="490" y2="420" />
                    <rect x="135" y="275" width="510" height="20" stroke="#E85D4A" />
                    <rect x="175" y="160" width="420" height="115" />
                    <line x1="395" y1="160" x2="395" y2="275" />
                    <rect x="150" y="140" width="480" height="20" />
                  </g>
                </svg>

                {/* Realistic Building Reveal */}
                <div
                  className="absolute inset-0 transition-opacity duration-200"
                  style={{
                    clipPath: `inset(0 ${100 - morph}% 0 0)`,
                    opacity: Math.max(0.15, modelOpacity),
                  }}
                >
                  <img
                    src="/images/home/independent-house.jpg"
                    alt="Modern residential architecture visualization"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>

                {/* Wipe Handle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#E85D4A] shadow-[0_0_14px_rgba(232,93,74,0.8)]"
                  style={{ left: `${morph}%` }}
                >
                  <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#EAF4F2] bg-[#E85D4A] text-xs font-bold text-white">
                    ⇄
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#CFE3E0]">
                  Sketch
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={morph}
                  aria-label="Compare architectural blueprint with rendered building"
                  onChange={(e) => {
                    setManual(true);
                    setMorph(Number(e.target.value));
                  }}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/25 accent-[#E85D4A]"
                />
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#EAF4F2]">
                  Structure
                </span>
              </div>
            </div>
          </div>

          {/* Split Right: Plain-Language Purpose & 6 Core Capabilities */}
          <div
            className={`lg:col-span-6 transition-transform duration-500 delay-75 ease-out ${
              visible ? 'translate-y-0' : 'translate-y-3'
            }`}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#CFE3E0] bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0E8C84]">
              About the Application
            </span>
            <h2
              id="about-heading"
              className="mt-4 text-3xl font-semibold leading-[1.14] tracking-tight text-[#152423] sm:text-4xl lg:text-[42px]"
            >
              One Intelligent Platform From Finding Land to Moving In.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#384F4D]">
              Finding a property is only the first step. BuildNest brings property selection, AI-assisted architectural layouts, transparent cost and labour planning, builder matching and construction progress tracking into one simple experience.
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#48605E]">
              Preliminary AI plans and cost projections help you make informed early decisions; licensed architects and engineers review and approve final drawings and site specifications.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {ABOUT_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="group flex items-start gap-3.5 rounded-2xl border border-[#CFE3E0] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#0E8C84] hover:shadow-sm"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F2] text-[#0E8C84] transition group-hover:bg-[#0E8C84] group-hover:text-white">
                      <Icon size={17} strokeWidth={1.75} />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#152423]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#48605E]">
                        {item.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/studio"
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/studio');
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#0E8C84] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#E85D4A]"
              >
                Try the 3D Building Studio
                <ArrowUpRight size={16} />
              </Link>
              <Link
                href="/discover"
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/discover');
                  }
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2B010B] transition hover:text-[#E85D4A]"
              >
                Browse Sample Properties
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
