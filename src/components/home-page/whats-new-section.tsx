'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Sparkles,
  Box,
  HardHat,
  Layers,
  Users,
  Calculator,
  Clock3,
  Activity,
  Bot,
  Send,
  ArrowUpRight,
  Sun,
  CloudRain,
  Thermometer,
} from 'lucide-react';

const PROPERTY_PREVIEWS = [
  { type: 'Plot', name: '40 × 50 ft Corner Plot', note: 'Supports G+1 Courtyard' },
  { type: 'Villa', name: 'East-Facing Courtyard Villa', note: '2,600 sq ft · Ready' },
  { type: 'Plot', name: '30 × 60 ft Avenue Plot', note: 'Compact Duplex Fit' },
];

const PLAN_PRESETS = [
  { label: '30 × 40 ft', type: '3 BHK Duplex', footprint: '780 sq ft / floor' },
  { label: '40 × 50 ft', type: '4 BHK Courtyard', footprint: '1,240 sq ft / floor' },
  { label: '50 × 80 ft', type: '5 BHK Pool Villa', footprint: '2,280 sq ft / floor' },
];

const CLIMATE_SPECS: Record<
  string,
  { masonry: string; roof: string; glazing: string }
> = {
  'Hot & Dry': {
    masonry: 'AAC Blocks + Lime Thermal Plaster',
    roof: 'High-SRI Cool Reflective Screed',
    glazing: 'Low-E Double Glass + Timber Louvers',
  },
  Coastal: {
    masonry: 'Pozzolana Concrete + Laterite Cladding',
    roof: 'Ventilated Clay Tile + Vapour Shield',
    glazing: 'Anodized Salt-Resistant Framing',
  },
  Moderate: {
    masonry: 'Fly-Ash Masonry + Acoustic Cavity',
    roof: 'Rainwater-Ready Green Terrace Slab',
    glazing: 'Laminated Acoustic Street Glazing',
  },
};

const ASSISTANT_ANSWERS: Record<string, string> = {
  'What materials suit a hot climate?':
    'Indicative AI guidance: AAC blocks with breathable lime plaster, timber sun louvers and high-SRI roof insulation help reduce heat gain. Confirm local supplier availability before ordering.',
  'How are labour needs calculated?':
    'Workforce estimates scale with total built-up area, number of floors and construction phase across structural, electrical, plumbing and finishing trades.',
  'Can I preview 2D & 3D layouts?':
    'Yes—switch between 2D dimensioned floor plans and interactive 3D building views in Building Studio before commissioning architect-approved drawings.',
};

export default function WhatsNewSection({
  onNavigate,
}: {
  onNavigate?: (href: string) => void;
}) {
  const [filter, setFilter] = useState<'All' | 'Plot' | 'Villa'>('All');
  const [planIdx, setPlanIdx] = useState(1);
  const [climate, setClimate] = useState<'Hot & Dry' | 'Coastal' | 'Moderate'>('Hot & Dry');
  const [sizeTier, setSizeTier] = useState<'Compact' | 'Family' | 'Large'>('Family');
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState(ASSISTANT_ANSWERS['Can I preview 2D & 3D layouts?']);

  const filteredProps = PROPERTY_PREVIEWS.filter((p) =>
    filter === 'All' ? true : p.type === filter
  );
  const activePlan = PLAN_PRESETS[planIdx];
  const activeMaterials = CLIMATE_SPECS[climate];

  const labourStats =
    sizeTier === 'Compact'
      ? { crew: '14–18 workers', duration: '7–9 months (Est.)', split: 'Masons, MEP & Finishers' }
      : sizeTier === 'Family'
      ? { crew: '20–26 workers', duration: '10–13 months (Est.)', split: 'Engineers, Masons, MEP & Finishers' }
      : { crew: '30–38 workers', duration: '14–18 months (Est.)', split: 'Full Multi-Trade Site Team' };

  function askAssistant(promptText: string) {
    const q = promptText.trim();
    if (!q) return;
    if (ASSISTANT_ANSWERS[q]) {
      setReply(ASSISTANT_ANSWERS[q]);
    } else if (/cost|budget|estimate/i.test(q)) {
      setReply(
        'Preliminary budget splits typically allocate ~54% to materials, ~28% to labour, ~10% to architectural & engineering services, and ~8% to contingencies.'
      );
    } else {
      setReply(
        `Preliminary AI response for "${q}": Open Building Studio to check plot setbacks, 3D massing, climate material options and phase-wise construction timelines.`
      );
    }
    setQuestion('');
  }

  return (
    <section
      id="whats-new"
      aria-labelledby="whats-new-heading"
      className="scroll-mt-[76px] bg-[#CFE3E0]/55 py-24 text-[#152423] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#CFE3E0] bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0E8C84]">
              What&apos;s New in Our Application?
            </span>
            <h2
              id="whats-new-heading"
              className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-[#152423] sm:text-4xl lg:text-[44px]"
            >
              Intelligent Tools Across Every Building Decision.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#384F4D]">
            Ten integrated AI capabilities—from matching properties and generating 2D/3D designs to forecasting materials, labour, timelines and live site progress.
          </p>
        </div>

        {/* Asymmetrical 12-Col Bento Grid Covering All 10 Features */}
        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-6 lg:grid-cols-12">
          {/* 1. AI-powered property recommendations (7 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#CFE3E0] bg-[#EAF4F2] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl md:col-span-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E8C84]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0E8C84] text-white">
                    <MapPin size={15} />
                  </span>
                  AI-Powered Property Recommendations
                </span>
                <div className="flex gap-1 rounded-full border border-[#CFE3E0] bg-white p-1">
                  {(['All', 'Plot', 'Villa'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilter(tab)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        filter === tab
                          ? 'bg-[#0E8C84] text-white'
                          : 'text-[#48605E] hover:text-[#E85D4A]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[#152423]">
                Smart Discovery Matched to Buildability
              </h3>
              <p className="mt-1.5 text-sm text-[#384F4D]">
                Recommend suitable plots and properties based on location, budget, preferences and future construction potential.
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {filteredProps.map((item) => (
                <div
                  key={item.name}
                  className="rounded-2xl border border-[#CFE3E0] bg-white p-3.5"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E85D4A]">
                    {item.type}
                  </span>
                  <div className="mt-1 text-sm font-semibold text-[#152423]">
                    {item.name}
                  </div>
                  <div className="mt-2 inline-block rounded-md bg-[#EAF4F2] px-2 py-0.5 text-[11px] font-medium text-[#0E8C84]">
                    {item.note}
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* 2 & 3. AI architectural design generation + 2D floor plans & 3D visualization (5 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#0B5A55] bg-[#0B5A55] p-6 text-[#EAF4F2] shadow-lg transition duration-300 hover:-translate-y-1 md:col-span-6 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CFE3E0]">
                <Sparkles size={15} className="text-[#E85D4A]" />
                AI Design + 2D &amp; 3D Visualization
              </span>
              <h3 className="mt-3 text-xl font-semibold text-white">
                AI Architectural Design Generation &amp; 2D/3D Views
              </h3>
              <p className="mt-1.5 text-sm text-[#CFE3E0]">
                Generate conceptual floor plans and inspect 2D layouts alongside 3D building massing for your exact plot dimensions.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {PLAN_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.label}
                    onClick={() => setPlanIdx(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      planIdx === idx
                        ? 'bg-[#E85D4A] text-white'
                        : 'bg-white/12 text-[#EAF4F2] hover:bg-white/22'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{activePlan.type}</span>
                <span className="text-[#CFE3E0]">{activePlan.footprint}</span>
              </div>
              <div className="mt-3 grid h-24 grid-cols-2 gap-1.5 rounded-xl bg-[#073B38] p-2">
                <div className="flex items-center justify-center rounded-lg border border-[#CFE3E0]/30 text-[11px] text-[#EAF4F2]">
                  Living &amp; Dining
                </div>
                <div className="flex items-center justify-center rounded-lg border border-[#CFE3E0]/30 text-[11px] text-[#EAF4F2]">
                  Kitchen &amp; Utility
                </div>
                <div className="flex items-center justify-center rounded-lg border border-[#CFE3E0]/30 text-[11px] text-[#EAF4F2]">
                  Master Sanctuary
                </div>
                <div className="flex items-center justify-center rounded-lg border border-[#E85D4A]/65 text-[11px] font-semibold text-[#E85D4A]">
                  3D Massing Ready
                </div>
              </div>
              <Link
                href="/studio"
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/studio');
                  }
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#EAF4F2] hover:text-[#E85D4A]"
              >
                <Box size={13} className="text-[#E85D4A]" />
                Open 2D/3D Building Studio <ArrowUpRight size={13} />
              </Link>
            </div>
          </article>

          {/* 4. Location-based builder recommendations (4 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#CFE3E0] bg-[#EAF4F2] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl md:col-span-3 lg:col-span-4">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#CFE3E0] text-[#0E8C84]">
                <HardHat size={18} />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-[#152423]">
                Location-Based Builder Recommendations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#384F4D]">
                Discover qualified builders and contractors active in your locality, filtered by building typology, budget scope and documented credentials.
              </p>
            </div>
            <div className="mt-4 rounded-xl border border-[#CFE3E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#2B010B]">
              Matched by: City Coverage · Structural Scope · Budget Fit
            </div>
          </article>

          {/* 5. Building material recommendations (8 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#CFE3E0] bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl md:col-span-3 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E8C84]">
                  <Layers size={15} className="text-[#E85D4A]" />
                  Intelligent Material Recommendations
                </span>
                <h3 className="mt-2 text-xl font-semibold text-[#152423]">
                  Matched to Location, Climate &amp; Building Type
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'Hot & Dry' as const, icon: Sun },
                  { key: 'Coastal' as const, icon: CloudRain },
                  { key: 'Moderate' as const, icon: Thermometer },
                ].map(({ key, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setClimate(key)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      climate === key
                        ? 'bg-[#0E8C84] text-white'
                        : 'bg-[#EAF4F2] text-[#152423] hover:bg-[#CFE3E0]'
                    }`}
                  >
                    <Icon size={13} />
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#CFE3E0]/60 bg-[#EAF4F2] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                  Wall Assembly
                </div>
                <div className="mt-1 text-sm font-semibold text-[#152423]">
                  {activeMaterials.masonry}
                </div>
              </div>
              <div className="rounded-2xl border border-[#CFE3E0]/60 bg-[#EAF4F2] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                  Roofing System
                </div>
                <div className="mt-1 text-sm font-semibold text-[#152423]">
                  {activeMaterials.roof}
                </div>
              </div>
              <div className="rounded-2xl border border-[#CFE3E0]/60 bg-[#EAF4F2] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                  Windows &amp; Shading
                </div>
                <div className="mt-1 text-sm font-semibold text-[#152423]">
                  {activeMaterials.glazing}
                </div>
              </div>
            </div>
          </article>

          {/* 6. Labour requirement estimation (4 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#CFE3E0] bg-[#EAF4F2] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl md:col-span-3 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E8C84]">
                  <Users size={15} className="text-[#E85D4A]" />
                  Labour Estimation
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
                  Size &amp; Type
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-[#152423]">
                Workforce Sizing by Project Scale
              </h3>
              <div className="mt-3 flex gap-1.5">
                {(['Compact', 'Family', 'Large'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSizeTier(t)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      sizeTier === t
                        ? 'bg-[#2B010B] text-white'
                        : 'border border-[#CFE3E0] bg-white text-[#152423] hover:border-[#0E8C84]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[#CFE3E0] bg-white p-4">
              <div className="text-lg font-semibold text-[#152423]">
                {labourStats.crew}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-[#E85D4A]">
                {labourStats.duration}
              </div>
              <div className="mt-1.5 text-xs text-[#48605E]">
                {labourStats.split}
              </div>
            </div>
          </article>

          {/* 7. Construction cost and budget estimation (4 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#CFE3E0] bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl md:col-span-3 lg:col-span-4">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E8C84]">
                <Calculator size={15} className="text-[#E85D4A]" />
                Cost &amp; Budget Estimation
              </span>
              <h3 className="mt-3 text-lg font-semibold text-[#152423]">
                Clear Indicative Cost Splits
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#48605E]">
                Break down preliminary material, labour and architectural allocations before finalizing contractor BOQs.
              </p>
            </div>
            <div className="mt-4">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#EAF4F2]">
                <div className="h-full bg-[#0E8C84]" style={{ width: '54%' }} />
                <div className="h-full bg-[#E85D4A]" style={{ width: '28%' }} />
                <div className="h-full bg-[#2B010B]" style={{ width: '18%' }} />
              </div>
              <div className="mt-2.5 flex justify-between text-[11px] font-medium text-[#384F4D]">
                <span>Materials ~54%</span>
                <span>Labour ~28%</span>
                <span>Design &amp; Buffer ~18%</span>
              </div>
            </div>
          </article>

          {/* 8 & 9. Construction timeline prediction + Real-time progress tracking (4 cols) */}
          <article className="flex flex-col justify-between rounded-[1.75rem] border border-[#CFE3E0] bg-[#EAF4F2] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl md:col-span-6 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0E8C84]">
                  <Clock3 size={15} className="text-[#E85D4A]" />
                  Timeline &amp; Live Tracking
                </span>
                <Activity size={15} className="text-[#0E8C84]" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-[#152423]">
                Duration Prediction &amp; Stage Progress
              </h3>
              <p className="mt-1 text-xs text-[#48605E]">
                Predict phase-by-phase schedules and monitor live milestones, photos and site expenses.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              {[
                { name: 'Foundation & Plinth', state: '100% Complete' },
                { name: 'Superstructure Frame', state: '65% Active' },
                { name: 'MEP & Finishing', state: 'Predicted Q4' },
              ].map((st) => (
                <div
                  key={st.name}
                  className="flex items-center justify-between rounded-xl border border-[#CFE3E0] bg-white px-3 py-2 text-xs"
                >
                  <span className="font-medium text-[#152423]">{st.name}</span>
                  <span className="font-semibold text-[#E85D4A]">{st.state}</span>
                </div>
              ))}
            </div>
          </article>

          {/* 10. AI-powered construction assistant (Full 12 cols) */}
          <article className="rounded-[1.75rem] border border-[#0B5A55] bg-[#0B5A55] p-6 text-[#EAF4F2] shadow-lg md:col-span-6 lg:col-span-12 sm:p-8">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#CFE3E0]">
                  <Bot size={14} className="text-[#E85D4A]" />
                  AI-Powered Construction Assistant
                </span>
                <h3 className="mt-3 text-2xl font-semibold text-white">
                  Instant Answers for Planning, Materials &amp; Budgets.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CFE3E0]">
                  Ask questions anytime about property suitability, floor plans, regional materials, workforce needs or cost estimates.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {Object.keys(ASSISTANT_ANSWERS).map((q) => (
                    <button
                      key={q}
                      onClick={() => askAssistant(q)}
                      className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white transition hover:border-[#E85D4A] hover:bg-[#E85D4A]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 lg:col-span-7">
                <div className="rounded-xl bg-[#073B38] p-4 text-sm leading-relaxed text-[#EAF4F2]">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-[#E85D4A]">
                    Assistant Preview
                  </span>
                  {reply}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    askAssistant(question);
                  }}
                  className="mt-3 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    aria-label="Ask AI Construction Assistant"
                    placeholder="Ask about floor plans, materials, labour or budget..."
                    className="flex-1 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-[#CFE3E0]/70 focus:border-[#E85D4A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send question"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E85D4A] text-white transition hover:bg-[#2B010B]"
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
