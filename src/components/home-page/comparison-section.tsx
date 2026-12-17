'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Ruler,
  Wallet,
  HardHat,
  Package,
  Users,
  Layers,
  ArrowRight,
  Sparkles,
  Unlink,
  Link2,
} from 'lucide-react';

interface DifferenceItem {
  id: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  conventionalLabel: string;
  conventionalDetail: string;
  aiLabel: string;
  aiDetail: string;
}

const DIFFERENCES: DifferenceItem[] = [
  {
    id: 'search',
    icon: Search,
    conventionalLabel: 'Property searching',
    conventionalDetail: 'Static listings filtered only by price and location.',
    aiLabel: 'Intelligent property recommendations',
    aiDetail: 'Matched to plot buildability, preferences and construction fit.',
  },
  {
    id: 'planning',
    icon: Ruler,
    conventionalLabel: 'Manual planning',
    conventionalDetail: 'Wait weeks for initial layout drafts before checking feasibility.',
    aiLabel: 'AI-powered architectural planning',
    aiDetail: 'Instant conceptual 2D plans & 3D volumes ready for architect review.',
  },
  {
    id: 'budget',
    icon: Wallet,
    conventionalLabel: 'Manual budget calculation',
    conventionalDetail: 'Disconnected spreadsheets that miss phase-level cost shifts.',
    aiLabel: 'Intelligent cost estimation',
    aiDetail: 'Indicative material, labour and execution splits updated together.',
  },
  {
    id: 'builder',
    icon: HardHat,
    conventionalLabel: 'Independent builder searching',
    conventionalDetail: 'Cold-calling directories without structured project matching.',
    aiLabel: 'Personalized builder recommendations',
    aiDetail: 'Contractors matched by city scope, building type and budget tier.',
  },
  {
    id: 'material',
    icon: Package,
    conventionalLabel: 'Manual material selection',
    conventionalDetail: 'Generic material choices overlooking local climate stress.',
    aiLabel: 'Location-based material recommendations',
    aiDetail: 'Assemblies tailored to regional climate, geography and durability.',
  },
  {
    id: 'labour',
    icon: Users,
    conventionalLabel: 'Manual labour planning',
    conventionalDetail: 'Guessing trade crew counts and phase durations.',
    aiLabel: 'Automated labour estimation',
    aiDetail: 'Projected trade teams and phase schedules based on size & type.',
  },
  {
    id: 'management',
    icon: Layers,
    conventionalLabel: 'Separate construction management',
    conventionalDetail: 'Progress updates scattered across chat threads and emails.',
    aiLabel: 'Integrated construction platform',
    aiDetail: 'Unified milestones, expenses, site photos and handover tracking.',
  },
];

export default function ComparisonSection({
  reducedMotion,
  onStartProject,
}: {
  reducedMotion: boolean;
  onStartProject: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [unity, setUnity] = useState(reducedMotion ? 100 : 25);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (reducedMotion || manual) return;
    const el = sectionRef.current;
    if (!el) return;

    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const viewH = window.innerHeight;
      const raw = (viewH * 0.85 - rect.top) / (viewH * 0.75 + rect.height * 0.35);
      setUnity(Math.round(Math.max(0, Math.min(1, raw)) * 100));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [reducedMotion, manual]);

  const progress = unity / 100;
  const activeDiff = DIFFERENCES[selectedIdx];

  return (
    <section
      id="comparison"
      ref={sectionRef}
      aria-labelledby="comparison-heading"
      className="scroll-mt-[76px] bg-[#FFFFFF] py-24 text-[#1C1710] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E6DEC8] bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#926C15]">
            Platform Comparison
          </span>
          <h2
            id="comparison-heading"
            className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-[#1C1710] sm:text-4xl lg:text-[44px]"
          >
            What Makes Us Different?
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#4F4535] sm:text-base">
            See how an integrated AI architecture and construction platform replaces fragmented workflows across every stage—without juggling disconnected tools.
          </p>
        </div>

        {/* Interactive Journey Transformation Bar */}
        <div className="mx-auto mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-[#E6DEC8] bg-white px-5 py-3.5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1C1710]">
            <span>
              {unity < 40
                ? 'Conventional Fragmented Workflow'
                : unity < 75
                ? 'Connecting Architecture, Materials & Trades'
                : 'Unified AI Construction Ecosystem'}
            </span>
            <span className="tabular-nums text-[#DBB42C]">{unity}% Integrated</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={unity}
            aria-label="Animate transformation from fragmented tools to integrated building platform"
            onChange={(e) => {
              setManual(true);
              setUnity(Number(e.target.value));
            }}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E6DEC8] accent-[#DBB42C]"
          />
        </div>

        {/* Split-Screen Storytelling Layout */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT: Interactive 7-Pair Journey Selector */}
          <div className="flex flex-col justify-between rounded-[2rem] border border-[#E6DEC8] bg-[#E6DEC8]/45 p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#1C1710]">
                  <Unlink size={13} />
                  Select a Capability to Contrast
                </span>
                <span className="text-xs font-semibold text-[#1C1710]/70">
                  0{selectedIdx + 1} / 0{DIFFERENCES.length}
                </span>
              </div>

              {/* 7 Interactive Pill Rows */}
              <div className="mt-5 space-y-2.5">
                {DIFFERENCES.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === selectedIdx;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedIdx(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                        isActive
                          ? 'border-[#926C15] bg-[#926C15] text-white shadow-md'
                          : 'border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]/50 hover:bg-[#FFFFFF]/40'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            isActive
                              ? 'bg-[#DBB42C] text-white'
                              : 'bg-[#FFFFFF] text-[#926C15]'
                          }`}
                        >
                          <Icon size={15} />
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-[11px] line-through ${
                              isActive ? 'text-[#FFFFFF]/80' : 'text-[#6B5E48]/70'
                            }`}
                          >
                            {item.conventionalLabel}
                          </div>
                          <div className="truncate text-sm font-semibold">
                            {item.aiLabel}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        size={15}
                        className={`shrink-0 transition-transform ${
                          isActive ? 'translate-x-0.5 text-white' : 'text-[#6B5E48]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Live Split Contrast Card + Animated Ecosystem */}
          <div className="flex flex-col justify-between gap-6 rounded-[2rem] border border-[#76550F] bg-[#76550F] p-6 text-[#FFFFFF] shadow-[0_30px_70px_rgba(146,108,21,0.2)] sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBB42C] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                  <Link2 size={13} />
                  Connected Ecosystem View
                </span>
                <span className="text-xs text-[#E6DEC8]">Interactive Visual</span>
              </div>

              {/* Active Contrast Detail Cards */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E6DEC8]">
                    Conventional Approach
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-white">
                    {activeDiff.conventionalLabel}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#E6DEC8]">
                    {activeDiff.conventionalDetail}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#DBB42C]/70 bg-[#926C15] p-4">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#DBB42C]">
                    <Sparkles size={11} />
                    Our AI Platform
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-white">
                    {activeDiff.aiLabel}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#FFFFFF]/85">
                    {activeDiff.aiDetail}
                  </p>
                </div>
              </div>
            </div>

            {/* Animated 3D Connected Ecosystem View with Interactive Transitions */}
            <div className="group/eco relative h-[300px] overflow-hidden rounded-2xl border border-[#FFE169]/30 bg-[#76550F] shadow-[inset_0_0_40px_rgba(0,0,0,0.22)]">
              {/* 3D Architectural Ecosystem Render with Dynamic Camera Tilt & Zoom per Capability */}
              <img
                src="/images/home/connected-ecosystem-3d.jpg"
                alt="3D architectural connected ecosystem visualization"
                loading="lazy"
                style={{
                  transform: reducedMotion
                    ? 'scale(1.02)'
                    : `perspective(1100px) rotateX(${((selectedIdx % 3) - 1) * 2.5}deg) rotateY(${((selectedIdx % 4) - 1.5) * 3}deg) scale(${1.05 + (selectedIdx % 2) * 0.04}) translate3d(${(selectedIdx - 3) * -5}px, ${((selectedIdx % 3) - 1) * -4}px, 0)`,
                }}
                className="h-full w-full object-cover object-center transition-all duration-700 ease-out"
              />

              {/* Subtle Golden Vignette & Animated Orbital Ring Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#5C410A]/85 via-[#5C410A]/15 to-[#5C410A]/30"
              />

              {/* Rotating 3D Ecosystem Node Ring & Active Beam */}
              <svg
                viewBox="0 0 560 300"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <circle
                  cx="280"
                  cy="146"
                  r="112"
                  fill="none"
                  stroke="rgba(255,225,105,0.34)"
                  strokeWidth="1.2"
                  strokeDasharray="5 7"
                />
                {DIFFERENCES.map((d, i) => {
                  const angle = ((-90 + (360 / DIFFERENCES.length) * i) * Math.PI) / 180;
                  const nx = 280 + Math.cos(angle) * 116;
                  const ny = 146 + Math.sin(angle) * 104;
                  const isSelected = i === selectedIdx;
                  return (
                    <g key={d.id} className="transition-all duration-500">
                      <line
                        x1="280"
                        y1="146"
                        x2={nx}
                        y2={ny}
                        stroke={isSelected ? '#FFE169' : 'rgba(255,225,105,0.28)'}
                        strokeWidth={isSelected ? '2.4' : '1'}
                      />
                      {isSelected && !reducedMotion && (
                        <circle
                          cx={nx}
                          cy={ny}
                          r="13"
                          fill="none"
                          stroke="#FFE169"
                          strokeWidth="1.5"
                          strokeOpacity="0.7"
                        >
                          <animate
                            attributeName="r"
                            values="7;15;7"
                            dur="2.2s"
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="stroke-opacity"
                            values="0.85;0.1;0.85"
                            dur="2.2s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}
                      <circle
                        cx={nx}
                        cy={ny}
                        r={isSelected ? 6.5 : 4}
                        fill={isSelected ? '#FAD643' : 'rgba(255,248,225,0.72)'}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Active Capability Floating Pill (Bottom-Left) */}
              <div
                key={activeDiff.id}
                className="pointer-events-none absolute bottom-3 left-3 max-w-[64%] rounded-xl border border-[#FFE169]/35 bg-[#5C410A]/80 px-3 py-2 text-white backdrop-blur-md transition-all duration-500"
              >
                <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#FAD643]">
                  0{selectedIdx + 1} · Active Node
                </div>
                <div className="truncate text-xs font-semibold text-white">
                  {activeDiff.aiLabel}
                </div>
              </div>

              <button
                onClick={onStartProject}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#DBB42C] px-4 py-1.5 text-xs font-semibold text-white shadow-md transition hover:bg-[#926C15]"
              >
                Start Unified Plan <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
