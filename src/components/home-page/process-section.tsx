'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  PenTool,
  Building,
  KeyRound,
  ArrowRight,
} from 'lucide-react';

interface ProcessStage {
  step: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  action: 'connect' | 'requirements' | 'studio';
}

const PROCESS_STAGES: ProcessStage[] = [
  {
    step: '01',
    title: 'Connect with Us',
    description:
      'Collect basic user details, location preferences and overall property or construction requirements.',
    icon: MessageSquare,
    action: 'connect',
  },
  {
    step: '02',
    title: 'Define Your Requirements',
    description:
      'Capture location, plot size, building type, target budget and preferred construction timeline.',
    icon: SlidersHorizontal,
    action: 'requirements',
  },
  {
    step: '03',
    title: 'AI Planning & Recommendations',
    description:
      'Recommend suitable builders, climate-matched building materials, estimated costs and required labour.',
    icon: Sparkles,
    action: 'requirements',
  },
  {
    step: '04',
    title: 'Approve Designs',
    description:
      'Review AI-assisted architectural designs, 2D floor plans and 3D visualizations until finalized with architects.',
    icon: PenTool,
    action: 'studio',
  },
  {
    step: '05',
    title: 'Live Progress',
    description:
      'Track construction stages, project expenses, daily site photos and verified progress updates in real time.',
    icon: Building,
    action: 'studio',
  },
  {
    step: '06',
    title: 'Move In',
    description:
      'Complete final inspections, compile project documentation and smoothly hand over your finished property.',
    icon: KeyRound,
    action: 'connect',
  },
];

export default function ProcessSection({
  onOpenConnect,
  onOpenRequirements,
  onOpenExpert,
  onGoStudio,
  reducedMotion,
}: {
  onOpenConnect: () => void;
  onOpenRequirements: () => void;
  onOpenExpert: () => void;
  onGoStudio: () => void;
  reducedMotion: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(reducedMotion);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    io.observe(el);
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0) setVisible(true);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  function handleAction(action: ProcessStage['action']) {
    if (action === 'connect') onOpenConnect();
    else if (action === 'requirements') onOpenRequirements();
    else onGoStudio();
  }

  return (
    <section
      id="process"
      ref={sectionRef}
      aria-labelledby="process-heading"
      className="scroll-mt-[76px] bg-white py-24 text-[#1C1710] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2
            id="process-heading"
            className="text-3xl font-semibold leading-[1.12] tracking-tight text-[#926C15] sm:text-4xl lg:text-[42px]"
          >
            Our Construction Process:
          </h2>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1C1710] sm:text-3xl">
            Discover. Plan. Design. Build. Track. Move In.
          </p>
        </div>

        {/* 3-Column × 2-Row Clean Stage Cards */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PROCESS_STAGES.map((stage, index) => {
            const Icon = stage.icon;
            return (
              <article
                key={stage.step}
                onClick={() => handleAction(stage.action)}
                style={{
                  transitionDelay: reducedMotion ? '0ms' : `${index * 70}ms`,
                }}
                className={`group flex min-h-[225px] cursor-pointer flex-col justify-between rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#926C15] hover:bg-white hover:shadow-[0_18px_40px_rgba(146,108,21,0.1)] ${
                  visible ? 'translate-y-0' : 'translate-y-3'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#926C15] transition group-hover:bg-[#926C15] group-hover:text-white">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <span className="text-xs font-bold tabular-nums tracking-widest text-[#1C1710]/45 transition group-hover:text-[#DBB42C]">
                      {stage.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold tracking-tight text-[#1C1710]">
                    {stage.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4F4535]">
                    {stage.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#926C15] transition group-hover:text-[#DBB42C]">
                  <span>Open Stage</span>
                  <ArrowRight
                    size={13}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </div>
              </article>
            );
          })}
        </div>

        {/* Talk to an Expert Split-Layout Consultation Card */}
        <article className="mt-6 grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF] shadow-sm transition hover:shadow-[0_18px_45px_rgba(146,108,21,0.12)] md:grid-cols-12">
          <div className="relative min-h-[220px] overflow-hidden md:col-span-5">
            <img
              src="/images/home/advisor-consultation.jpg"
              alt="Construction advisor consulting with homeowners over floor plans and material samples"
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          </div>

          <div className="flex flex-col justify-between gap-6 p-7 sm:p-9 md:col-span-7 md:flex-row md:items-center">
            <div className="max-w-md">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1C1710]/70">
                Construction Advisory
              </span>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#1C1710] sm:text-[28px]">
                Talk to our Construction Advisor
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4F4535]">
                Get guidance on plot readiness, preliminary AI estimates, material selection and connecting with qualified architects.
              </p>
            </div>

            <button
              onClick={onOpenExpert}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#DBB42C] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#76550F]"
            >
              Talk to an Expert
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
