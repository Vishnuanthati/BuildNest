'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import SecondaryNavBar from './secondary-nav-bar';

type EstimationTab =
  | 'select-plot'
  | 'requirements'
  | 'feasibility'
  | 'estimation'
  | 'additional'
  | 'report';

const ESTIMATION_TABS = [
  { id: 'select-plot', label: 'Select Your Plot', icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">🗺️</span> },
  { id: 'requirements', label: 'Enter Construction Requirements', icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">📋</span> },
  { id: 'feasibility', label: 'Plot and Building Feasibility', icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">🏛️</span> },
  { id: 'estimation', label: 'Construction Estimation', icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">🧮</span> },
  { id: 'additional', label: 'Additional Expenses', icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">💼</span> },
  { id: 'report', label: 'Final Estimation Report', icon: <span className="text-base leading-none drop-shadow-sm" aria-hidden="true">📊</span> },
] as const;

export default function EstimationPage() {
  const [activeTab, setActiveTab] = useState<EstimationTab>('select-plot');
  const [plotAreaSqYd, setPlotAreaSqYd] = useState(200);
  const [roadWidthFt, setRoadWidthFt] = useState(30);
  const [floors, setFloors] = useState(2);
  const [quality, setQuality] = useState<'Standard' | 'Premium' | 'Luxury'>('Premium');
  const [contingencyPct, setContingencyPct] = useState(8);
  const [approvalFees, setApprovalFees] = useState(250000);

  const plotSqFt = plotAreaSqYd * 9;
  const builtUpSqFt = Math.round(plotSqFt * 0.65 * floors);
  const ratePerSqFt = quality === 'Standard' ? 1850 : quality === 'Premium' ? 2350 : 3100;
  const baseConstructionCost = builtUpSqFt * ratePerSqFt;
  const contingencyCost = Math.round((baseConstructionCost * contingencyPct) / 100);
  const totalEstimatedCost = baseConstructionCost + contingencyCost + approvalFees;

  const formatInr = (amount: number) =>
    amount >= 10000000
      ? `₹${(amount / 10000000).toFixed(2)} Cr`
      : `₹${(amount / 100000).toFixed(2)} L`;

  return (
    <section className="min-h-[75vh] bg-[#FAF7F0]">
      <div className="border-b border-[#E6DEC8] bg-white px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#FBF7EC] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#926C15]">
              RealHouz Cost &amp; Feasibility Engine
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1C1710] sm:text-3xl">
              Construction Estimation
            </h1>
            <p className="mt-1 text-sm text-[#6B5E48]">
              Step-by-step plot selection, feasibility check, material &amp; labour estimation, and final project report.
            </p>
          </div>
        </div>
      </div>

      <SecondaryNavBar
        ariaLabel="Estimation Steps"
        variant="liquid-glass"
        tabs={ESTIMATION_TABS}
        activeId={activeTab}
        onSelect={(id) => setActiveTab(id as EstimationTab)}
      />

      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E6DEC8] bg-white p-6 shadow-sm sm:p-8">
          {activeTab === 'select-plot' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#1C1710]">1. Select Your Plot</h2>
                <p className="mt-1 text-sm text-[#6B5E48]">
                  Enter your plot dimensions and abutting road width to initialize the estimation.
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E48]">
                    Plot Area (Sq. Yards)
                  </span>
                  <input
                    type="number"
                    min={60}
                    max={2000}
                    value={plotAreaSqYd}
                    onChange={(e) => setPlotAreaSqYd(Math.max(60, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#1C1710] focus:border-[#926C15] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E48]">
                    Abutting Road Width (ft)
                  </span>
                  <input
                    type="number"
                    min={15}
                    max={120}
                    value={roadWidthFt}
                    onChange={(e) => setRoadWidthFt(Math.max(15, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#1C1710] focus:border-[#926C15] focus:outline-none"
                  />
                </label>
                <div className="flex flex-col justify-center rounded-xl border border-[#E6DEC8] bg-[#FBF7EC] p-4">
                  <span className="text-xs font-medium text-[#6B5E48]">Converted Plot Area</span>
                  <strong className="mt-1 text-lg font-bold text-[#926C15]">
                    {plotSqFt.toLocaleString('en-IN')} sq. ft
                  </strong>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('requirements')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#926C15] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7A5910]"
                >
                  Next: Enter Construction Requirements <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'requirements' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#1C1710]">2. Enter Construction Requirements</h2>
                <p className="mt-1 text-sm text-[#6B5E48]">
                  Choose floor count and specification grade for your build.
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E48]">
                    Number of Floors
                  </span>
                  <select
                    value={floors}
                    onChange={(e) => setFloors(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#1C1710] focus:border-[#926C15] focus:outline-none"
                  >
                    {[1, 2, 3, 4].map((f) => (
                      <option key={f} value={f}>
                        {f} {f === 1 ? 'Floor (G)' : `Floors (G+${f - 1})`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E48]">
                    Construction Specification
                  </span>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as 'Standard' | 'Premium' | 'Luxury')}
                    className="w-full rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#1C1710] focus:border-[#926C15] focus:outline-none"
                  >
                    <option value="Standard">Standard (₹1,850 / sq.ft)</option>
                    <option value="Premium">Premium (₹2,350 / sq.ft)</option>
                    <option value="Luxury">Luxury (₹3,100 / sq.ft)</option>
                  </select>
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('feasibility')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#926C15] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7A5910]"
                >
                  Next: Plot &amp; Building Feasibility <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'feasibility' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#1C1710]">3. Plot and Building Feasibility</h2>
                <p className="mt-1 text-sm text-[#6B5E48]">
                  Preliminary setback and coverage check based on your entered plot and road width.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF7EC] p-4">
                  <span className="text-xs text-[#6B5E48]">Estimated Built-Up Area</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{builtUpSqFt.toLocaleString('en-IN')} sq.ft</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF7EC] p-4">
                  <span className="text-xs text-[#6B5E48]">Ground Coverage</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">65% (Indicative)</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF7EC] p-4">
                  <span className="text-xs text-[#6B5E48]">Road Access Status</span>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                    <CheckCircle2 size={16} /> {roadWidthFt >= 30 ? 'Eligible for G+2 / Stilt' : 'Standard Residential'}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('estimation')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#926C15] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7A5910]"
                >
                  Next: Construction Estimation <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'estimation' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#1C1710]">4. Construction Estimation</h2>
                <p className="mt-1 text-sm text-[#6B5E48]">
                  Breakdown of civil structure, finishing, MEP, and labour costs.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E6DEC8] p-4">
                  <span className="text-xs text-[#6B5E48]">Civil &amp; Structure (55%)</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{formatInr(Math.round(baseConstructionCost * 0.55))}</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] p-4">
                  <span className="text-xs text-[#6B5E48]">Finishing &amp; Flooring (25%)</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{formatInr(Math.round(baseConstructionCost * 0.25))}</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] p-4">
                  <span className="text-xs text-[#6B5E48]">Electrical &amp; Plumbing (12%)</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{formatInr(Math.round(baseConstructionCost * 0.12))}</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FBF7EC] p-4">
                  <span className="text-xs font-semibold text-[#926C15]">Base Construction Total</span>
                  <p className="mt-1 text-lg font-bold text-[#926C15]">{formatInr(baseConstructionCost)}</p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('additional')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#926C15] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7A5910]"
                >
                  Next: Additional Expenses <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'additional' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#1C1710]">5. Additional Expenses</h2>
                <p className="mt-1 text-sm text-[#6B5E48]">
                  Include municipal approvals, utility connections, and contingency buffer.
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E48]">
                    Contingency Buffer (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={contingencyPct}
                    onChange={(e) => setContingencyPct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#1C1710] focus:border-[#926C15] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5E48]">
                    Approvals &amp; Utility Connections (INR)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={25000}
                    value={approvalFees}
                    onChange={(e) => setApprovalFees(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#1C1710] focus:border-[#926C15] focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#926C15] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7A5910]"
                >
                  View Final Estimation Report <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'report' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DEC8] pb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#1C1710]">6. Final Estimation Report</h2>
                  <p className="mt-1 text-sm text-[#6B5E48]">
                    Complete summary for {plotAreaSqYd} sq.yd plot · {floors} floor(s) · {quality} specification.
                  </p>
                </div>
                <div className="rounded-xl bg-[#926C15] px-5 py-3 text-right text-white">
                  <span className="block text-[11px] uppercase tracking-wider opacity-85">Total Estimated Budget</span>
                  <strong className="text-2xl font-bold">{formatInr(totalEstimatedCost)}</strong>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] p-4">
                  <span className="text-xs text-[#6B5E48]">Base Construction</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{formatInr(baseConstructionCost)}</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] p-4">
                  <span className="text-xs text-[#6B5E48]">Contingency ({contingencyPct}%)</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{formatInr(contingencyCost)}</p>
                </div>
                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] p-4">
                  <span className="text-xs text-[#6B5E48]">Approvals &amp; Utilities</span>
                  <p className="mt-1 text-lg font-bold text-[#1C1710]">{formatInr(approvalFees)}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
