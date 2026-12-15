'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Layers,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  computeExpansionPlan,
  type BudgetTier,
  type ExpansionOptions,
  type ExpansionReport,
  type GeneratedBuildingPlan,
  type ProjectDesignBrief,
} from '@/lib/design-studio';
import FloorPlan2D from './floor-plan-2d';

const Building3DView = dynamic(() => import('./building-3d-view'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2] text-sm text-[#48605E]">
      Loading 3D Expansion Model…
    </div>
  ),
});

function formatInr(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

export default function FutureExpansionPlanner({
  basePlan,
  brief,
  tier,
  onSaveExpansion,
}: {
  basePlan: GeneratedBuildingPlan;
  brief: ProjectDesignBrief;
  tier: BudgetTier;
  onSaveExpansion?: (report: ExpansionReport) => void;
}) {
  const [opts, setOpts] = useState<ExpansionOptions>({
    addFloors: 1,
    addRooms: 0,
    extendBuildingSqFt: 0,
    terraceGarden: true,
    rooftopSeating: true,
    penthouse: false,
    additionalBalconies: true,
    expandParking: false,
    solarPanels: true,
    existingStructure: {
      foundationType: 'Isolated Footing',
      columnGrid: '9" × 15" RCC columns @ 12–14 ft span',
      buildingAgeYears: 0,
      loadBearingWall: false,
    },
  });

  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string>('');
  const [existingPlanName, setExistingPlanName] = useState<string>('');
  const [viewTab, setViewTab] = useState<'3d' | '2d'>('3d');
  const [floor2D, setFloor2D] = useState<number>(Math.max(0, basePlan.floors - 1));

  const report = useMemo(
    () => computeExpansionPlan(basePlan, brief, tier, opts),
    [basePlan, brief, tier, opts]
  );

  function handleExistingPhoto(file: File | undefined) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return;
    const url = URL.createObjectURL(file);
    setExistingPhotoUrl(url);
    setOpts((prev) => ({
      ...prev,
      existingStructure: { ...prev.existingStructure, photoName: file.name },
    }));
  }

  return (
    <div className="space-y-6 rounded-3xl border border-[#CFE3E0] bg-white p-6 shadow-sm">
      {/* Header & Mandatory Structural Safety Disclaimer */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#CFE3E0] pb-5 lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E85D4A]">
            <Layers size={13} /> Future Expansion Planner
          </span>
          <h3 className="mt-1 text-2xl font-semibold text-[#152423]">
            Plan Future Floors, Rooftop Living &amp; Solar Extensions
          </h3>
          <p className="mt-1 text-xs text-[#48605E]">
            Simulate additional floors, penthouses, terrace gardens, or structural extensions on top of your existing or designed structure.
          </p>
        </div>
        {onSaveExpansion && (
          <button
            type="button"
            onClick={() => onSaveExpansion(report)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0E8C84] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#E85D4A]"
          >
            Save Expansion Plan
            <ArrowUpRight size={14} />
          </button>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#E4C897] bg-[#FFF7E7] p-4 text-xs leading-relaxed text-[#6E4514]">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#C46B1E]" />
        <div>
          <strong>Engineering Verification Required:</strong> {report.safetyDisclaimer}
        </div>
      </div>

      {/* Controls Grid: Existing Building Details + Expansion Options */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2]/50 p-5 lg:col-span-5">
          <h4 className="text-sm font-semibold text-[#152423]">
            1. Existing Building &amp; Structural Context
          </h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="cursor-pointer rounded-xl border border-dashed border-[#0E8C84]/50 bg-white p-3 text-center text-xs font-medium text-[#0E8C84] hover:bg-[#EAF4F2]/50">
              <Upload size={16} className="mx-auto mb-1" />
              {opts.existingStructure.photoName ? opts.existingStructure.photoName : 'Upload Existing Photo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => handleExistingPhoto(e.target.files?.[0])}
              />
            </label>

            <label className="cursor-pointer rounded-xl border border-dashed border-[#0E8C84]/50 bg-white p-3 text-center text-xs font-medium text-[#0E8C84] hover:bg-[#EAF4F2]/50">
              <Upload size={16} className="mx-auto mb-1" />
              {existingPlanName || 'Upload Floor Plan'}
              <input
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setExistingPlanName(f.name);
                    setOpts((prev) => ({
                      ...prev,
                      existingStructure: { ...prev.existingStructure, floorPlanName: f.name },
                    }));
                  }
                }}
              />
            </label>
          </div>

          {existingPhotoUrl && (
            <img
              src={existingPhotoUrl}
              alt="Uploaded existing building reference"
              className="h-32 w-full rounded-xl border border-[#CFE3E0] object-cover"
            />
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="!mb-0 text-xs">
              Foundation Type
              <select
                value={opts.existingStructure.foundationType}
                onChange={(e) =>
                  setOpts((p) => ({
                    ...p,
                    existingStructure: {
                      ...p.existingStructure,
                      foundationType: e.target.value as ExpansionOptions['existingStructure']['foundationType'],
                    },
                  }))
                }
              >
                <option value="Isolated Footing">Isolated Footing</option>
                <option value="Combined / Raft">Combined / Raft</option>
                <option value="Pile Foundation">Pile Foundation</option>
                <option value="Unknown">Unknown (Unverified)</option>
              </select>
            </label>
            <label className="!mb-0 text-xs">
              Building Age (Years)
              <input
                type="number"
                min="0"
                max="80"
                value={opts.existingStructure.buildingAgeYears}
                onChange={(e) =>
                  setOpts((p) => ({
                    ...p,
                    existingStructure: {
                      ...p.existingStructure,
                      buildingAgeYears: Math.max(0, Number(e.target.value) || 0),
                    },
                  }))
                }
              />
            </label>
          </div>

          <label className="!mb-0 text-xs">
            Column Grid &amp; Structural Notes
            <input
              value={opts.existingStructure.columnGrid}
              onChange={(e) =>
                setOpts((p) => ({
                  ...p,
                  existingStructure: { ...p.existingStructure, columnGrid: e.target.value },
                }))
              }
            />
          </label>

          <label className="check-label !mb-0 text-xs">
            <input
              type="checkbox"
              checked={opts.existingStructure.loadBearingWall}
              onChange={(e) =>
                setOpts((p) => ({
                  ...p,
                  existingStructure: { ...p.existingStructure, loadBearingWall: e.target.checked },
                }))
              }
            />
            Existing structure uses load-bearing walls (instead of full RCC frame)
          </label>
        </div>

        {/* Right: Expansion Options */}
        <div className="space-y-4 rounded-2xl border border-[#CFE3E0] bg-white p-5 lg:col-span-7">
          <h4 className="text-sm font-semibold text-[#152423]">
            2. Select Future Expansion Scope
          </h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="!mb-0 text-xs">
              Add Upper Floors
              <select
                value={opts.addFloors}
                onChange={(e) => setOpts((p) => ({ ...p, addFloors: Number(e.target.value) }))}
              >
                <option value={0}>None (0 floors)</option>
                <option value={1}>Add 1 Floor (+1)</option>
                <option value={2}>Add Multiple Floors (+2)</option>
              </select>
            </label>
            <label className="!mb-0 text-xs">
              Add Extra Rooms
              <select
                value={opts.addRooms}
                onChange={(e) => setOpts((p) => ({ ...p, addRooms: Number(e.target.value) }))}
              >
                <option value={0}>None</option>
                <option value={1}>+1 Room</option>
                <option value={2}>+2 Rooms</option>
                <option value={3}>+3 Rooms</option>
              </select>
            </label>
            <label className="!mb-0 text-xs">
              Extend Ground Wing (sq ft)
              <input
                type="number"
                min="0"
                max="1500"
                step="50"
                value={opts.extendBuildingSqFt}
                onChange={(e) =>
                  setOpts((p) => ({
                    ...p,
                    extendBuildingSqFt: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {(
              [
                ['terraceGarden', 'Terrace garden'],
                ['rooftopSeating', 'Rooftop seating area'],
                ['penthouse', 'Add penthouse'],
                ['additionalBalconies', 'Additional balconies'],
                ['expandParking', 'Expand parking space'],
                ['solarPanels', 'Solar panels'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className={`check-label !mb-0 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  opts[key]
                    ? 'border-[#0E8C84] bg-[#EAF4F2] text-[#0E8C84]'
                    : 'border-[#CFE3E0] bg-white text-[#152423]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={opts[key]}
                  onChange={(e) => setOpts((p) => ({ ...p, [key]: e.target.checked }))}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {/* Expansion Delta Metrics */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#094A46] p-4 text-white sm:grid-cols-4">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                Added Built-Up
              </span>
              <strong className="mt-1 block text-base font-bold">
                +{report.addedBuiltUpSqFt.toLocaleString('en-IN')} sq ft
              </strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                Additional Cost
              </span>
              <strong className="mt-1 block text-base font-bold text-[#FFD5CC]">
                {formatInr(report.additionalCostInr)}
              </strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                Extra Duration
              </span>
              <strong className="mt-1 block text-base font-bold">
                +{report.additionalDays}d (~{report.additionalMonths}m)
              </strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#CFE3E0]">
                Extra Workforce
              </span>
              <strong className="mt-1 block text-base font-bold">
                +{report.additionalWorkers} crew
              </strong>
            </div>
          </div>

          {/* Additional Material Highlights */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {report.additionalMaterials.map((m) => (
              <div
                key={m.name}
                className="rounded-xl border border-[#CFE3E0] bg-[#EAF4F2]/55 px-3 py-2 text-xs"
              >
                <span className="block text-[10px] text-[#48605E]">{m.name}</span>
                <strong className="font-semibold text-[#152423]">
                  {m.quantity.toLocaleString('en-IN')} {m.unit}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preliminary Structural Indicators */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {report.structuralIndicators.map((ind) => (
          <div
            key={ind.title}
            className="rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2]/40 p-4 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[#152423]">{ind.title}</strong>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  ind.status === 'High Load Advisory'
                    ? 'bg-[#FCE8E6] text-[#B33928]'
                    : ind.status === 'Requires Inspection'
                    ? 'bg-[#FFF3DF] text-[#8A5619]'
                    : 'bg-[#E1F3EE] text-[#0E8C84]'
                }`}
              >
                {ind.status === 'Feasible Concept' ? (
                  <CheckCircle2 size={11} />
                ) : (
                  <ShieldAlert size={11} />
                )}
                {ind.status}
              </span>
            </div>
            <p className="mt-2 leading-relaxed text-[#48605E]">{ind.detail}</p>
          </div>
        ))}
      </div>

      {/* Before & After Comparison View (3D & 2D) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#152423]">
            <Sparkles size={16} className="text-[#0E8C84]" />
            <span>
              Before vs After Expansion ({basePlan.floors} Floors → {report.proposedPlan.floors} Floors)
            </span>
          </div>
          <div className="inline-flex rounded-xl border border-[#CFE3E0] bg-[#EAF4F2] p-1">
            <button
              type="button"
              onClick={() => setViewTab('3d')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                viewTab === '3d' ? 'bg-[#0E8C84] text-white' : 'text-[#152423]'
              }`}
            >
              3D Before &amp; After
            </button>
            <button
              type="button"
              onClick={() => setViewTab('2d')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                viewTab === '2d' ? 'bg-[#0E8C84] text-white' : 'text-[#152423]'
              }`}
            >
              2D Before &amp; After
            </button>
          </div>
        </div>

        {viewTab === '3d' ? (
          <Building3DView
            plan={report.proposedPlan}
            comparisonPlan={basePlan}
            showBeforeAfter
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <FloorPlan2D
              plan={basePlan}
              selectedFloor={Math.min(floor2D, basePlan.floors - 1)}
              onSelectFloor={setFloor2D}
              titlePrefix="Existing"
            />
            <FloorPlan2D
              plan={report.proposedPlan}
              selectedFloor={Math.min(floor2D, report.proposedPlan.floors - 1)}
              onSelectFloor={setFloor2D}
              titlePrefix="Proposed Future"
            />
          </div>
        )}
      </div>
    </div>
  );
}
