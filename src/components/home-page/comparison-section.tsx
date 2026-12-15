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
      className="scroll-mt-[76px] bg-[#EAF4F2] py-24 text-[#152423] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#CFE3E0] bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0E8C84]">
            Platform Comparison
          </span>
          <h2
            id="comparison-heading"
            className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-[#152423] sm:text-4xl lg:text-[44px]"
          >
            What Makes Us Different?
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#384F4D] sm:text-base">
            See how an integrated AI architecture and construction platform replaces fragmented workflows across every stage—without juggling disconnected tools.
          </p>
        </div>

        {/* Interactive Journey Transformation Bar */}
        <div className="mx-auto mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-[#CFE3E0] bg-white px-5 py-3.5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#152423]">
            <span>
              {unity < 40
                ? 'Conventional Fragmented Workflow'
                : unity < 75
                ? 'Connecting Architecture, Materials & Trades'
                : 'Unified AI Construction Ecosystem'}
            </span>
            <span className="tabular-nums text-[#E85D4A]">{unity}% Integrated</span>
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
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#CFE3E0] accent-[#E85D4A]"
          />
        </div>

        {/* Split-Screen Storytelling Layout */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT: Interactive 7-Pair Journey Selector */}
          <div className="flex flex-col justify-between rounded-[2rem] border border-[#CFE3E0] bg-[#CFE3E0]/45 p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#2B010B]">
                  <Unlink size={13} />
                  Select a Capability to Contrast
                </span>
                <span className="text-xs font-semibold text-[#2B010B]/70">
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
                          ? 'border-[#0E8C84] bg-[#0E8C84] text-white shadow-md'
                          : 'border-[#CFE3E0] bg-white text-[#152423] hover:border-[#0E8C84]/50 hover:bg-[#EAF4F2]/40'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            isActive
                              ? 'bg-[#E85D4A] text-white'
                              : 'bg-[#EAF4F2] text-[#0E8C84]'
                          }`}
                        >
                          <Icon size={15} />
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-[11px] line-through ${
                              isActive ? 'text-[#EAF4F2]/80' : 'text-[#48605E]/70'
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
                          isActive ? 'translate-x-0.5 text-white' : 'text-[#48605E]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Live Split Contrast Card + Animated Ecosystem */}
          <div className="flex flex-col justify-between gap-6 rounded-[2rem] border border-[#0B5A55] bg-[#0B5A55] p-6 text-[#EAF4F2] shadow-[0_30px_70px_rgba(14,140,132,0.2)] sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D4A] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                  <Link2 size={13} />
                  Connected Ecosystem View
                </span>
                <span className="text-xs text-[#CFE3E0]">Interactive Visual</span>
              </div>

              {/* Active Contrast Detail Cards */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#CFE3E0]">
                    Conventional Approach
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-white">
                    {activeDiff.conventionalLabel}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#CFE3E0]">
                    {activeDiff.conventionalDetail}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E85D4A]/70 bg-[#2B010B] p-4">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#E85D4A]">
                    <Sparkles size={11} />
                    Our AI Platform
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-white">
                    {activeDiff.aiLabel}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#EAF4F2]/85">
                    {activeDiff.aiDetail}
                  </p>
                </div>
              </div>
            </div>

            {/* Animated Plot -> Completed Building + Connected Spokes */}
            <div className="relative flex h-[285px] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#073B38]">
              <svg
                viewBox="0 0 560 300"
                className="h-full w-full"
                aria-label="Animated transformation from empty plot to connected architectural building"
              >
                <circle
                  cx="280"
                  cy="150"
                  r="112"
                  fill="none"
                  stroke="rgba(207,227,224,0.22)"
                  strokeDasharray="4 6"
                />
                {DIFFERENCES.map((d, i) => {
                  const angle = ((-90 + (360 / DIFFERENCES.length) * i) * Math.PI) / 180;
                  const nx = 280 + Math.cos(angle) * 116;
                  const ny = 150 + Math.sin(angle) * 108;
                  const threshold = i / DIFFERENCES.length;
                  const lineP = Math.max(0, Math.min(1, (progress - threshold * 0.45) / 0.45));
                  const isSelected = i === selectedIdx;
                  return (
                    <g key={d.id}>
                      <line
                        x1="280"
                        y1="150"
                        x2={280 + (nx - 280) * lineP}
                        y2={150 + (ny - 150) * lineP}
                        stroke={isSelected || lineP > 0.7 ? '#E85D4A' : '#CFE3E0'}
                        strokeWidth={isSelected ? '2.4' : '1.4'}
                        strokeOpacity={0.35 + lineP * 0.65}
                      />
                      <circle
                        cx={nx}
                        cy={ny}
                        r={isSelected ? 7 : 4.5}
                        fill={isSelected ? '#E85D4A' : '#CFE3E0'}
                      />
                    </g>
                  );
                })}

                {/* Central Isometric Building */}
                <g transform="translate(280, 158)">
                  <polygon
                    points="0,34 62,8 0,-18 -62,8"
                    fill="#0E8C84"
                    stroke="#CFE3E0"
                    strokeWidth="1.4"
                  />
                  <g style={{ opacity: Math.min(1, Math.max(0, (progress - 0.12) / 0.25)) }}>
                    <polygon points="0,24 46,5 0,-14 -46,5" fill="#CFE3E0" />
                  </g>
                  <g style={{ opacity: Math.min(1, Math.max(0, (progress - 0.32) / 0.28)) }}>
                    <polygon points="-40,3 0,20 0,-6 -40,-22" fill="#EAF4F2" />
                    <polygon points="0,20 40,3 40,-22 0,-6" fill="#A6C8C3" />
                    <polygon points="0,-6 40,-22 0,-38 -40,-22" fill="#FFFFFF" />
                  </g>
                  <g style={{ opacity: Math.min(1, Math.max(0, (progress - 0.58) / 0.32)) }}>
                    <polygon points="-35,-21 6,-4 6,-27 -35,-44" fill="#EAF4F2" />
                    <polygon points="6,-4 38,-19 38,-42 6,-27" fill="#CFE3E0" />
                    <polygon points="6,-27 38,-42 -3,-58 -35,-44" fill="#E85D4A" />
                  </g>
                </g>
              </svg>

              <button
                onClick={onStartProject}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#E85D4A] px-4 py-1.5 text-xs font-semibold text-white shadow-md transition hover:bg-[#2B010B]"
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
