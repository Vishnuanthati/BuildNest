'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  Building2,
  Calculator,
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  History,
  Layers,
  Paintbrush,
  Redo2,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  computeConstructionEstimate,
  computeConstructionTimeline,
  defaultDesignBrief,
  generateBuildingPlan,
  type BudgetTier,
  type ExpansionReport,
  type GeneratedBuildingPlan,
  type ProjectDesignBrief,
} from '@/lib/design-studio';
import FloorPlan2D from './floor-plan-2d';
import EstimationReport from './estimation-report';
import FutureExpansionPlanner from './future-expansion-planner';

const Building3DView = dynamic(() => import('./building-3d-view'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[480px] items-center justify-center rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF] text-sm text-[#6B5E48]">
      Preparing interactive 3D studio…
    </div>
  ),
});

const EXAMPLE_EDIT_COMMANDS = [
  'Change the building colour to cream and brown.',
  'Increase the size of the living room.',
  'Add a modern interior design.',
  'Add another bedroom.',
  'Change the kitchen into a modular kitchen.',
  'Add a balcony to the first floor.',
  'Add wooden flooring to the bedrooms.',
];

export default function CreateProjectStudio({
  ownerId,
  onSaveToProjects,
  onBackToProjects,
  tell,
}: {
  ownerId: string;
  onSaveToProjects: (payload: {
    id: string;
    name: string;
    brief: ProjectDesignBrief;
    plan: GeneratedBuildingPlan;
  }) => void;
  onBackToProjects: () => void;
  tell: (msg: string) => void;
}) {
  const [projectId] = useState<string>(() => crypto.randomUUID());
  const [brief, setBrief] = useState<ProjectDesignBrief>(defaultDesignBrief);
  const [plotPhotoUrl, setPlotPhotoUrl] = useState<string>('');
  const [layoutUrl, setLayoutUrl] = useState<string>('');
  const [plotAnalysis, setPlotAnalysis] = useState<{
    source: string;
    terrain: string;
    roadEdge: string;
    surroundings: string;
    observations: string[];
    confirmationRequired: string;
  } | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [editingAi, setEditingAi] = useState(false);
  const [history, setHistory] = useState<GeneratedBuildingPlan[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [draftPlan, setDraftPlan] = useState<GeneratedBuildingPlan | null>(null);
  const [comparePrevious, setComparePrevious] = useState(false);

  const [studioTab, setStudioTab] = useState<'design' | 'estimation' | 'expansion'>('design');
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | '2d' | '3d'>('split');
  const [selectedFloor2D, setSelectedFloor2D] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [nlCommand, setNlCommand] = useState('');

  // Estimation & timeline controls
  const [tier, setTier] = useState<BudgetTier>('Standard');
  const [customRates, setCustomRates] = useState<Record<string, number>>({});
  const [startDate, setStartDate] = useState('2027-01-15');
  const [weatherBufferDays, setWeatherBufferDays] = useState(12);
  const [workforceFactor, setWorkforceFactor] = useState(1);

  const committedPlan = historyIdx >= 0 ? history[historyIdx] : null;
  const activePlan = draftPlan ?? committedPlan;
  const previousPlan = historyIdx > 0 ? history[historyIdx - 1] : null;

  useEffect(() => {
    if (activePlan && selectedFloor2D >= activePlan.floors) {
      setSelectedFloor2D(Math.max(0, activePlan.floors - 1));
    }
  }, [activePlan, selectedFloor2D]);

  const estimate = useMemo(() => {
    if (!activePlan) return null;
    return computeConstructionEstimate(activePlan, brief, tier, customRates);
  }, [activePlan, brief, tier, customRates]);

  const timeline = useMemo(() => {
    if (!activePlan || !estimate) return null;
    return computeConstructionTimeline(activePlan, estimate, {
      startDate,
      weatherBufferDays,
      workforceFactor,
    });
  }, [activePlan, estimate, startDate, weatherBufferDays, workforceFactor]);

  function pushPlanVersion(nextPlan: GeneratedBuildingPlan, label?: string) {
    const versionNum = history.length + 1;
    const stamped: GeneratedBuildingPlan = {
      ...nextPlan,
      versionLabel: label || `v${versionNum}.0 · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      updatedAt: new Date().toISOString(),
    };
    const truncated = history.slice(0, historyIdx + 1);
    const updated = [...truncated, stamped];
    setHistory(updated);
    setHistoryIdx(updated.length - 1);
    setDraftPlan(null);
  }

  async function handlePlotPhotoSelect(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      tell('Choose a PNG, JPG or WEBP plot image under 5 MB.');
      return;
    }
    const url = URL.createObjectURL(file);
    setPlotPhotoUrl(url);
    setBrief((b) => ({ ...b, plotPhotoName: file.name, plotDimensionsConfirmed: false }));
    setAnalyzingImage(true);
    try {
      const form = new FormData();
      form.append('image', file);
      form.append('location', brief.location);
      form.append('facing', brief.facing);
      const res = await fetch('/api/design-studio/analyze-plot', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setPlotAnalysis(data);
      setBrief((b) => ({
        ...b,
        plotPhotoSummary: `${data.terrain}. ${data.roadEdge}.`,
      }));
      tell('Plot photo analyzed. Confirm actual dimensions and boundaries below.');
    } catch (e) {
      tell((e as Error).message);
    } finally {
      setAnalyzingImage(false);
    }
  }

  function handleLayoutSelect(file: File | undefined) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      tell('Blueprint file must be under 8 MB.');
      return;
    }
    setLayoutUrl(file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
    setBrief((b) => ({ ...b, layoutImageName: file.name }));
    tell(`Layout reference "${file.name}" attached.`);
  }

  async function handleGenerateDesign(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!brief.plotDimensionsConfirmed && brief.plotPhotoName) {
      tell('Please confirm your actual plot dimensions and boundaries before generating.');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/design-studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brief),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not generate building design.');
      setBrief(json.brief);
      pushPlanVersion(json.plan, `v${history.length + 1}.0 · Generated Design`);
      setStudioTab('design');
      tell('2D floor plan and synchronized 3D building model generated.');
    } catch (err) {
      tell((err as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleNaturalLanguageEdit(commandText: string) {
    if (!activePlan || !commandText.trim()) return;
    setEditingAi(true);
    try {
      const res = await fetch('/api/design-studio/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: commandText, plan: activePlan }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to edit design.');
      pushPlanVersion(json.plan, `v${history.length + 1}.0 · ${json.changes?.[0]?.slice(0, 34) || 'AI Edit'}`);
      setNlCommand('');
      tell(json.changes?.join(' ') || 'Design updated.');
    } catch (err) {
      tell((err as Error).message);
    } finally {
      setEditingAi(false);
    }
  }

  function updateDraft(mutator: (curr: GeneratedBuildingPlan) => GeneratedBuildingPlan) {
    if (!activePlan) return;
    setDraftPlan(mutator(JSON.parse(JSON.stringify(activePlan))));
  }

  function handleApplyChanges() {
    if (!draftPlan) {
      tell('No pending manual customization changes to apply.');
      return;
    }
    pushPlanVersion(draftPlan, `v${history.length + 1}.0 · Customized`);
    tell('Custom edits applied to 2D floor plan, 3D model, and estimates.');
  }

  function handleUndo() {
    if (historyIdx <= 0) return;
    setDraftPlan(null);
    setHistoryIdx((idx) => idx - 1);
    tell('Reverted to previous design version.');
  }

  function handleRedo() {
    if (historyIdx >= history.length - 1) return;
    setDraftPlan(null);
    setHistoryIdx((idx) => idx + 1);
    tell('Restored next design version.');
  }

  function handleResetDesign() {
    if (!history.length) return;
    setDraftPlan(null);
    setHistoryIdx(0);
    tell('Reset to initial generated design.');
  }

  async function persistDesign(finalized: boolean, expansion?: ExpansionReport | null) {
    if (!activePlan || !estimate || !timeline) return;
    const planToSave: GeneratedBuildingPlan = {
      ...activePlan,
      finalized: finalized || activePlan.finalized,
    };
    if (finalized) {
      pushPlanVersion(planToSave, `v${history.length + 1}.0 · Finalized Design`);
    }

    try {
      await fetch('/api/design-studio/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-buildvista-owner': ownerId,
        },
        body: JSON.stringify({
          id: projectId,
          name: brief.projectName,
          brief,
          plan: planToSave,
          versions: history,
          tier,
          estimate,
          timeline,
          expansion: expansion ?? null,
        }),
      });
    } catch {}

    onSaveToProjects({
      id: projectId,
      name: brief.projectName,
      brief,
      plan: planToSave,
    });

    if (finalized) {
      setStudioTab('estimation');
      tell('Design finalized! Smart Construction Estimation and Timeline unlocked.');
    } else {
      tell(`"${brief.projectName}" saved to Projects.`);
    }
  }

  function handleDownloadDesign() {
    if (!activePlan || !estimate || !timeline) return;
    const reportPayload = {
      projectName: brief.projectName,
      brief,
      plan: activePlan,
      estimate,
      timeline,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brief.projectName.replace(/[^a-z0-9-_]+/gi, '_')}-design-pack.json`;
    a.click();
    URL.revokeObjectURL(url);
    tell('Downloaded design specification & estimation pack.');
  }

  const selectedRoom = activePlan?.rooms.find((r) => r.id === selectedRoomId) ?? null;

  return (
    <section className="section page-section space-y-8">
      {/* Studio Animated Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E6DEC8] bg-[#926C15] p-7 text-white shadow-[0_22px_55px_rgba(146,108,21,0.18)] sm:p-9">
        <video
          src="/videos/hero-structure.mp4"
          poster="/images/home/construction-project.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#634509]/95 via-[#76550F]/85 to-[#926C15]/65"
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <button
              type="button"
              onClick={onBackToProjects}
              className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <ArrowLeft size={14} />
              Back to Projects
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBB42C] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                <Sparkles size={12} /> AI Building Design Studio
              </span>
              <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E6DEC8]">
                2D Plan + Synchronized 3D + Cost &amp; Schedule
              </span>
            </div>
            <h1 className="mt-3 !text-3xl !font-semibold !tracking-tight text-white sm:!text-4xl">
              Create Your Project
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#E6DEC8]">
              Upload your plot photo or blueprint, describe your ideal home or commercial space, generate synchronized 2D/3D concepts, customize via AI commands, and inspect dynamic INR cost &amp; 13-phase timelines.
            </p>
          </div>

          {activePlan && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStudioTab('design')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  studioTab === 'design'
                    ? 'bg-white text-[#1C1710]'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Building2 size={14} /> 2D &amp; 3D Design
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('estimation')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  studioTab === 'estimation'
                    ? 'bg-white text-[#1C1710]'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Calculator size={14} /> Cost &amp; Timeline
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('expansion')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  studioTab === 'expansion'
                    ? 'bg-white text-[#1C1710]'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Layers size={14} /> Future Expansion Planner
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Step 1: Plot Information, Image Upload & User Requirements Form */}
      <form
        onSubmit={handleGenerateDesign}
        className="grid grid-cols-1 gap-6 rounded-3xl border border-[#E6DEC8] bg-white p-6 shadow-sm lg:grid-cols-12"
      >
        {/* Left: Plot Info & Uploads */}
        <div className="space-y-4 lg:col-span-6">
          <div className="border-b border-[#E6DEC8] pb-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
              Step 1 · Plot Information &amp; Image Upload
            </span>
            <h2 className="mt-1 !text-xl font-semibold text-[#1C1710]">
              Plot Specs, Photo &amp; Blueprint
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="!mb-0 sm:col-span-2">
              Project Name
              <input
                required
                value={brief.projectName}
                onChange={(e) => setBrief({ ...brief, projectName: e.target.value })}
                placeholder="e.g. Kokapet Dream Courtyard"
              />
            </label>

            <label className="!mb-0 sm:col-span-2">
              Plot Location
              <input
                required
                value={brief.location}
                onChange={(e) => setBrief({ ...brief, location: e.target.value })}
                placeholder="e.g. Kokapet, Hyderabad, Telangana"
              />
            </label>

            <label className="!mb-0">
              Plot Width (ft)
              <input
                type="number"
                min="15"
                max="500"
                required
                value={brief.widthFt}
                onChange={(e) => {
                  const widthFt = Math.max(15, Number(e.target.value) || 15);
                  setBrief({
                    ...brief,
                    widthFt,
                    totalAreaSqFt: Math.round(widthFt * brief.lengthFt),
                  });
                }}
              />
            </label>

            <label className="!mb-0">
              Plot Length (ft)
              <input
                type="number"
                min="15"
                max="500"
                required
                value={brief.lengthFt}
                onChange={(e) => {
                  const lengthFt = Math.max(15, Number(e.target.value) || 15);
                  setBrief({
                    ...brief,
                    lengthFt,
                    totalAreaSqFt: Math.round(brief.widthFt * lengthFt),
                  });
                }}
              />
            </label>

            <label className="!mb-0">
              Total Plot Area (sq ft)
              <input
                type="number"
                min="225"
                max="250000"
                required
                value={brief.totalAreaSqFt}
                onChange={(e) =>
                  setBrief({ ...brief, totalAreaSqFt: Math.max(225, Number(e.target.value) || 225) })
                }
              />
            </label>

            <label className="!mb-0">
              Plot Facing Direction
              <select
                value={brief.facing}
                onChange={(e) =>
                  setBrief({ ...brief, facing: e.target.value as ProjectDesignBrief['facing'] })
                }
              >
                {(['North', 'East', 'South', 'West'] as const).map((d) => (
                  <option key={d} value={d}>
                    {d} Facing
                  </option>
                ))}
              </select>
            </label>

            <label className="!mb-0">
              Road Access Width (ft)
              <input
                type="number"
                min="10"
                max="200"
                required
                value={brief.roadAccessFt}
                onChange={(e) =>
                  setBrief({ ...brief, roadAccessFt: Math.max(10, Number(e.target.value) || 10) })
                }
              />
            </label>

            <label className="!mb-0">
              Building Type
              <select
                value={brief.buildingType}
                onChange={(e) =>
                  setBrief({
                    ...brief,
                    buildingType: e.target.value as ProjectDesignBrief['buildingType'],
                  })
                }
              >
                {(['Residential', 'Villa', 'Apartment', 'Commercial'] as const).map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </label>

            <label className="!mb-0">
              Number of Floors
              <select
                value={brief.floors}
                onChange={(e) => setBrief({ ...brief, floors: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Floor (Ground)' : 'Floors'}
                  </option>
                ))}
              </select>
            </label>

            <label className="!mb-0">
              Construction Budget (₹ INR)
              <input
                type="number"
                min="500000"
                step="100000"
                required
                value={brief.budgetInr}
                onChange={(e) =>
                  setBrief({ ...brief, budgetInr: Math.max(500000, Number(e.target.value) || 500000) })
                }
              />
            </label>
          </div>

          {/* Plot Photo & Blueprint Uploads with Preview, Replace, Remove */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF]/45 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1C1710]">
                <span>Plot Photo / Land Image</span>
                {plotPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlotPhotoUrl('');
                      setPlotAnalysis(null);
                      setBrief((b) => ({ ...b, plotPhotoName: undefined, plotPhotoSummary: undefined }));
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#C6422F] hover:underline"
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                )}
              </div>
              {plotPhotoUrl ? (
                <div className="mt-2 space-y-2">
                  <img
                    src={plotPhotoUrl}
                    alt="Uploaded plot preview"
                    className="h-28 w-full rounded-xl object-cover"
                  />
                  <label className="!mb-0 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#926C15] hover:underline">
                    <RefreshCw size={12} /> Replace photo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => void handlePlotPhotoSelect(e.target.files?.[0])}
                    />
                  </label>
                </div>
              ) : (
                <label className="!mb-0 mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#926C15]/50 bg-white px-3 py-5 text-center text-xs text-[#6B5E48] hover:border-[#926C15]">
                  <Upload size={18} className="mb-1 text-[#926C15]" />
                  <span>{analyzingImage ? 'Analyzing plot image…' : 'Upload plot photo (PNG/JPG)'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => void handlePlotPhotoSelect(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>

            <div className="rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF]/45 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1C1710]">
                <span>Existing Layout / Blueprint (Optional)</span>
                {brief.layoutImageName && (
                  <button
                    type="button"
                    onClick={() => {
                      setLayoutUrl('');
                      setBrief((b) => ({ ...b, layoutImageName: undefined }));
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#C6422F] hover:underline"
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                )}
              </div>
              {brief.layoutImageName ? (
                <div className="mt-2 space-y-2">
                  {layoutUrl ? (
                    <img
                      src={layoutUrl}
                      alt="Uploaded plot blueprint preview"
                      className="h-28 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-28 items-center justify-center rounded-xl bg-white px-3 text-center text-xs font-medium text-[#926C15]">
                      {brief.layoutImageName}
                    </div>
                  )}
                  <label className="!mb-0 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#926C15] hover:underline">
                    <RefreshCw size={12} /> Replace layout
                    <input
                      type="file"
                      accept="application/pdf,image/png,image/jpeg"
                      className="sr-only"
                      onChange={(e) => handleLayoutSelect(e.target.files?.[0])}
                    />
                  </label>
                </div>
              ) : (
                <label className="!mb-0 mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#926C15]/50 bg-white px-3 py-5 text-center text-xs text-[#6B5E48] hover:border-[#926C15]">
                  <Upload size={18} className="mb-1 text-[#926C15]" />
                  <span>Upload existing layout / PDF</span>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    className="sr-only"
                    onChange={(e) => handleLayoutSelect(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          </div>

          {plotAnalysis && (
            <div className="rounded-2xl border border-[#926C15]/35 bg-[#FFFFFF] p-4 text-xs text-[#1C1710]">
              <div className="flex items-center gap-1.5 font-semibold text-[#926C15]">
                <Eye size={14} /> AI Plot Photo Observation ({plotAnalysis.source})
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#4F4535]">
                {plotAnalysis.observations.map((obs) => (
                  <li key={obs}>{obs}</li>
                ))}
              </ul>
              <p className="mt-2 flex items-start gap-1.5 font-medium text-[#85531E]">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                {plotAnalysis.confirmationRequired}
              </p>
            </div>
          )}

          <label className="check-label !mb-0 rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/55 p-3 text-xs">
            <input
              type="checkbox"
              checked={brief.plotDimensionsConfirmed}
              onChange={(e) => setBrief({ ...brief, plotDimensionsConfirmed: e.target.checked })}
            />
            <span>
              I confirm the plot width ({brief.widthFt} ft), length ({brief.lengthFt} ft), and boundaries manually (exact measurements cannot be determined from a photo alone).
            </span>
          </label>
        </div>

        {/* Right: User Requirements & Natural Language Prompt */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
          <div className="space-y-4">
            <div className="border-b border-[#E6DEC8] pb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#926C15]">
                Step 2 · Requirements &amp; AI Prompt
              </span>
              <h2 className="mt-1 !text-xl font-semibold text-[#1C1710]">
                Rooms, Style, Vastu &amp; Custom Needs
              </h2>
            </div>

            <label className="!mb-0">
              Describe Your Building Requirements (Natural Language)
              <textarea
                rows={3}
                value={brief.naturalPrompt}
                onChange={(e) => setBrief({ ...brief, naturalPrompt: e.target.value })}
                placeholder="e.g. I want a modern two-floor building with three bedrooms, a spacious living room, car parking, a small garden, white exterior walls and a modern interior design."
              />
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="!mb-0">
                Bedrooms
                <input
                  type="number"
                  min="0"
                  max="12"
                  value={brief.bedrooms}
                  onChange={(e) =>
                    setBrief({ ...brief, bedrooms: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </label>
              <label className="!mb-0">
                Bathrooms
                <input
                  type="number"
                  min="1"
                  max="14"
                  value={brief.bathrooms}
                  onChange={(e) =>
                    setBrief({ ...brief, bathrooms: Math.max(1, Number(e.target.value) || 1) })
                  }
                />
              </label>
              <label className="!mb-0 sm:col-span-2">
                Colour Preference
                <input
                  value={brief.colorPreference}
                  onChange={(e) => setBrief({ ...brief, colorPreference: e.target.value })}
                  placeholder="e.g. White, Cream & Brown, Ocean Teal"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['livingRoom', 'Living room'],
                  ['kitchenDining', 'Kitchen & dining'],
                  ['balcony', 'Balcony'],
                  ['parkingArea', 'Parking area'],
                  ['garden', 'Garden'],
                  ['homeOffice', 'Home office'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className={`check-label !mb-0 rounded-xl border px-3 py-2 text-xs font-medium ${
                    brief[key]
                      ? 'border-[#926C15] bg-[#FFFFFF] text-[#926C15]'
                      : 'border-[#E6DEC8] bg-white text-[#6B5E48]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={brief[key]}
                    onChange={(e) => setBrief({ ...brief, [key]: e.target.checked })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="!mb-0">
                Interior Preference
                <select
                  value={brief.interiorPreference}
                  onChange={(e) => setBrief({ ...brief, interiorPreference: e.target.value })}
                >
                  <option>Modern Minimal</option>
                  <option>Warm Contemporary</option>
                  <option>Coastal Courtyard</option>
                  <option>Classic Timber</option>
                </select>
              </label>
              <label className="!mb-0">
                Exterior Preference
                <select
                  value={brief.exteriorPreference}
                  onChange={(e) => setBrief({ ...brief, exteriorPreference: e.target.value })}
                >
                  <option>Contemporary Concrete &amp; Louvers</option>
                  <option>Travertine &amp; Teak Pavilion</option>
                  <option>Minimalist Stucco &amp; Glass</option>
                  <option>Brick &amp; Terracotta Courtyard</option>
                </select>
              </label>
              <label className="!mb-0">
                Vastu Preference
                <select
                  value={brief.vastuPreference}
                  onChange={(e) => setBrief({ ...brief, vastuPreference: e.target.value })}
                >
                  <option>Vastu-aligned (NE entry / SE kitchen)</option>
                  <option>Flexible Vastu Priority</option>
                  <option>Non-Vastu / Daylight Priority</option>
                </select>
              </label>
            </div>

            <label className="!mb-0">
              Additional Customized Requirements
              <input
                value={brief.customRequirements}
                onChange={(e) => setBrief({ ...brief, customRequirements: e.target.value })}
                placeholder="e.g. Puja alcove, EV charger in parking, senior-friendly ground bedroom…"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#926C15] px-6 py-4 text-sm font-semibold text-white shadow-md transition hover:bg-[#DBB42C]"
          >
            <Wand2 size={17} />
            {generating ? 'Generating 2D & 3D Building Design…' : 'Generate My Building Design'}
          </button>
        </div>
      </form>

      {/* Skeleton Loading State during AI Generation */}
      {generating && (
        <div className="grid animate-pulse grid-cols-1 gap-5 rounded-3xl border border-[#E6DEC8] bg-white p-6 lg:grid-cols-2">
          <div className="h-[420px] rounded-2xl bg-[#FFFFFF]" />
          <div className="h-[420px] rounded-2xl bg-[#FFFFFF]" />
        </div>
      )}

      {/* Generated Design Workspace */}
      {activePlan && !generating && (
        <>
          {/* Design Toolbar with ALL Required Action Buttons */}
          <div className="rounded-3xl border border-[#E6DEC8] bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E6DEC8] pb-4 lg:flex-row lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#FFFFFF] px-3 py-1 text-[11px] font-bold text-[#926C15]">
                    {activePlan.versionLabel}
                  </span>
                  {activePlan.finalized && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#926C15] px-3 py-1 text-[11px] font-bold text-white">
                      <CheckCircle2 size={12} /> Finalized Design
                    </span>
                  )}
                  {draftPlan && (
                    <span className="rounded-full bg-[#FFF3DF] px-3 py-1 text-[11px] font-semibold text-[#8A5619]">
                      Unsaved Custom Edits — click Apply Changes
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#4F4535]">{activePlan.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditDrawerOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    editDrawerOpen
                      ? 'bg-[#DBB42C] text-white'
                      : 'border border-[#E6DEC8] bg-[#FFFFFF] text-[#1C1710] hover:border-[#926C15]'
                  }`}
                >
                  <Paintbrush size={14} /> Edit Design
                </button>
                <button
                  type="button"
                  onClick={handleApplyChanges}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#926C15] bg-white px-3.5 py-2 text-xs font-semibold text-[#926C15] hover:bg-[#FFFFFF]"
                >
                  Apply Changes
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateDesign()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1710] hover:border-[#926C15]"
                >
                  <RefreshCw size={13} /> Regenerate Design
                </button>
                <button
                  type="button"
                  disabled={historyIdx <= 0}
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-xs font-semibold text-[#1C1710]"
                >
                  <Undo2 size={13} /> Undo
                </button>
                <button
                  type="button"
                  disabled={historyIdx >= history.length - 1}
                  onClick={handleRedo}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-xs font-semibold text-[#1C1710]"
                >
                  <Redo2 size={13} /> Redo
                </button>
                <button
                  type="button"
                  onClick={handleResetDesign}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-xs font-semibold text-[#1C1710]"
                >
                  <RotateCcw size={13} /> Reset Design
                </button>
                <button
                  type="button"
                  disabled={!previousPlan}
                  onClick={() => setComparePrevious((c) => !c)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    comparePrevious
                      ? 'border-[#926C15] bg-[#926C15] text-white'
                      : 'border-[#E6DEC8] bg-white text-[#1C1710]'
                  }`}
                >
                  Compare Previous Design
                </button>
                <button
                  type="button"
                  onClick={() => void persistDesign(false)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6DEC8] bg-white px-3.5 py-2 text-xs font-semibold text-[#926C15] hover:border-[#926C15]"
                >
                  <BookmarkCheck size={14} /> Save Design
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDesign}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E6DEC8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1710] hover:border-[#926C15]"
                >
                  <Download size={14} /> Download Design
                </button>
                <button
                  type="button"
                  onClick={() => void persistDesign(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#926C15] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#DBB42C]"
                >
                  <FileCheck2 size={14} /> Finalize Design
                </button>
              </div>
            </div>

            {/* Natural Language AI Editing Bar */}
            <div className="mt-4 space-y-2.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={nlCommand}
                  onChange={(e) => setNlCommand(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleNaturalLanguageEdit(nlCommand);
                    }
                  }}
                  aria-label="Natural language AI design edit command"
                  placeholder='AI Edit Command, e.g. "Change the building colour to cream and brown" or "Add wooden flooring to the bedrooms"'
                  className="flex-1"
                />
                <button
                  type="button"
                  disabled={editingAi || !nlCommand.trim()}
                  onClick={() => void handleNaturalLanguageEdit(nlCommand)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#926C15] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#DBB42C]"
                >
                  <Send size={14} />
                  {editingAi ? 'Applying AI Edit…' : 'Apply AI Command'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLE_EDIT_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => void handleNaturalLanguageEdit(cmd)}
                    className="rounded-full border border-[#E6DEC8] bg-[#FFFFFF]/70 px-3 py-1 text-[11px] font-medium text-[#1C1710] transition hover:border-[#926C15] hover:bg-[#926C15] hover:text-white"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Customization Drawer (All 16 Customizable Dimensions) */}
            {editDrawerOpen && (
              <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF]/55 p-5 sm:grid-cols-2 lg:grid-cols-4">
                <label className="!mb-0 text-xs">
                  Exterior Colour
                  <select
                    value={activePlan.style.exteriorColor}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.exteriorColor = e.target.value;
                        return p;
                      })
                    }
                  >
                    <option value="#FFFFFF">Crisp White</option>
                    <option value="#F5EFE2">Warm Cream</option>
                    <option value="#EFE1D6">Sandstone Clay</option>
                    <option value="#DDE3E4">Architectural Stone Grey</option>
                    <option value="#E5ECE7">Soft Sage</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Accent / Trim Colour
                  <select
                    value={activePlan.style.accentColor}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.accentColor = e.target.value;
                        return p;
                      })
                    }
                  >
                    <option value="#926C15">Ocean Teal</option>
                    <option value="#7A543E">Walnut Brown</option>
                    <option value="#C65D45">Terracotta</option>
                    <option value="#3B301C">Charcoal Slate</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Interior Wall Colour
                  <select
                    value={activePlan.style.wallColor}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.wallColor = e.target.value;
                        p.rooms = p.rooms.map((r) =>
                          r.kind === 'parking' || r.kind === 'garden' ? r : { ...r, wallColor: e.target.value }
                        );
                        return p;
                      })
                    }
                  >
                    <option value="#FFFFFF">Pure Chalk White</option>
                    <option value="#FAF6EE">Ivory Cream</option>
                    <option value="#FFFFFF">Sea Mist</option>
                    <option value="#F4F8F5">Sage Whisper</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Interior Design Theme
                  <select
                    value={activePlan.style.interiorTheme}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.interiorTheme = e.target.value;
                        return p;
                      })
                    }
                  >
                    <option>Modern Minimal</option>
                    <option>Modern Designer Interior</option>
                    <option>Warm Contemporary</option>
                    <option>Coastal Courtyard</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Bedroom Flooring
                  <select
                    value={activePlan.style.bedroomFlooring}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.bedroomFlooring = e.target.value;
                        p.rooms = p.rooms.map((r) =>
                          r.kind === 'bedroom' ? { ...r, flooring: e.target.value } : r
                        );
                        return p;
                      })
                    }
                  >
                    <option>Vitrified Tile</option>
                    <option>Engineered Oak Wood</option>
                    <option>Italian Marble</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Kitchen Design
                  <select
                    value={activePlan.style.kitchenStyle}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.kitchenStyle = e.target.value;
                        p.rooms = p.rooms.map((r) =>
                          r.kind === 'kitchen' ? { ...r, label: e.target.value } : r
                        );
                        return p;
                      })
                    }
                  >
                    <option>Standard Countertop</option>
                    <option>Modular Kitchen</option>
                    <option>Island Modular Kitchen</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Bathroom Design
                  <select
                    value={activePlan.style.bathroomStyle}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.bathroomStyle = e.target.value;
                        return p;
                      })
                    }
                  >
                    <option>Contemporary Ceramic</option>
                    <option>Spa Glass Partition</option>
                    <option>Natural Stone Wetroom</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Roof Design
                  <select
                    value={activePlan.style.roofStyle}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.roofStyle = e.target.value as GeneratedBuildingPlan['style']['roofStyle'];
                        p.features.solarPanels = e.target.value === 'Solar Canopy';
                        p.features.terraceGarden = e.target.value === 'Pergola Terrace';
                        return p;
                      })
                    }
                  >
                    <option value="Flat Parapet">Flat Parapet</option>
                    <option value="Pergola Terrace">Pergola Terrace</option>
                    <option value="Sloped Contemporary">Sloped Contemporary</option>
                    <option value="Solar Canopy">Solar Canopy</option>
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Number of Floors
                  <select
                    value={activePlan.floors}
                    onChange={(e) => {
                      const nextFloors = Number(e.target.value);
                      const nextBrief = { ...brief, floors: nextFloors };
                      setBrief(nextBrief);
                      setDraftPlan(generateBuildingPlan(nextBrief));
                    }}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Floor(s)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Parking Bays
                  <select
                    value={activePlan.features.parkingBays}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.features.parkingBays = Number(e.target.value);
                        return p;
                      })
                    }
                  >
                    {[0, 1, 2, 3].map((n) => (
                      <option key={n} value={n}>
                        {n} Car Bay(s)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="!mb-0 text-xs">
                  Lighting Style
                  <select
                    value={activePlan.style.lightingMode}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.style.lightingMode = e.target.value as GeneratedBuildingPlan['style']['lightingMode'];
                        return p;
                      })
                    }
                  >
                    <option value="Daylight Natural">Daylight Natural</option>
                    <option value="Warm Evening">Warm Evening</option>
                  </select>
                </label>

                <label className="check-label !mb-0 self-end rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-xs">
                  <input
                    type="checkbox"
                    checked={activePlan.features.balconyFloors.length > 0}
                    onChange={(e) =>
                      updateDraft((p) => {
                        p.features.balconyFloors = e.target.checked ? [Math.min(1, p.floors - 1)] : [];
                        return p;
                      })
                    }
                  />
                  Include Upper Balcony
                </label>

                {/* Selected Room Width / Depth / Position Editor */}
                {selectedRoom ? (
                  <div className="sm:col-span-2 lg:col-span-4 grid grid-cols-1 gap-3 rounded-xl border border-[#926C15]/35 bg-white p-3.5 sm:grid-cols-4">
                    <div className="text-xs">
                      <span className="font-bold text-[#926C15]">Selected Room</span>
                      <div className="mt-1 font-semibold text-[#1C1710]">{selectedRoom.label}</div>
                    </div>
                    <label className="!mb-0 text-xs">
                      Room Width (ft)
                      <input
                        type="number"
                        min="4"
                        max={activePlan.footprintWidthFt}
                        step="0.5"
                        value={selectedRoom.widthFt}
                        onChange={(e) =>
                          updateDraft((p) => {
                            p.rooms = p.rooms.map((r) =>
                              r.id === selectedRoom.id
                                ? { ...r, widthFt: Math.max(4, Number(e.target.value) || 4) }
                                : r
                            );
                            return p;
                          })
                        }
                      />
                    </label>
                    <label className="!mb-0 text-xs">
                      Room Depth (ft)
                      <input
                        type="number"
                        min="4"
                        max={activePlan.footprintDepthFt}
                        step="0.5"
                        value={selectedRoom.depthFt}
                        onChange={(e) =>
                          updateDraft((p) => {
                            p.rooms = p.rooms.map((r) =>
                              r.id === selectedRoom.id
                                ? { ...r, depthFt: Math.max(4, Number(e.target.value) || 4) }
                                : r
                            );
                            return p;
                          })
                        }
                      />
                    </label>
                    <label className="!mb-0 text-xs">
                      Shift Position X (ft)
                      <input
                        type="number"
                        min="0"
                        max={activePlan.plotWidthFt - 4}
                        step="0.5"
                        value={selectedRoom.xFt}
                        onChange={(e) =>
                          updateDraft((p) => {
                            p.rooms = p.rooms.map((r) =>
                              r.id === selectedRoom.id
                                ? { ...r, xFt: Math.max(0, Number(e.target.value) || 0) }
                                : r
                            );
                            return p;
                          })
                        }
                      />
                    </label>
                  </div>
                ) : (
                  <p className="sm:col-span-2 lg:col-span-4 !m-0 text-xs text-[#6B5E48]">
                    Tip: Click any room in the 2D Floor Plan below to adjust its width, depth, or position.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Synchronized Design Tab vs Estimation Tab vs Expansion Planner Tab */}
          {studioTab === 'design' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[#E6DEC8] bg-white p-1">
                  {(
                    [
                      ['split', 'Synchronized 2D + 3D'],
                      ['2d', '2D Floor Plan Only'],
                      ['3d', '3D Model Only'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setViewMode(key)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        viewMode === key ? 'bg-[#926C15] text-white' : 'text-[#1C1710]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {activePlan.aiNotes.length > 0 && (
                  <div className="text-xs text-[#4F4535]">
                    <strong>AI Design Note:</strong> {activePlan.aiNotes[0]}
                  </div>
                )}
              </div>

              <div
                className={`grid gap-6 ${
                  viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {viewMode !== '3d' && (
                  <FloorPlan2D
                    plan={activePlan}
                    selectedFloor={selectedFloor2D}
                    onSelectFloor={setSelectedFloor2D}
                    selectedRoomId={selectedRoomId}
                    onSelectRoom={setSelectedRoomId}
                  />
                )}
                {viewMode !== '2d' && (
                  <Building3DView
                    plan={activePlan}
                    comparisonPlan={comparePrevious ? previousPlan : null}
                    showBeforeAfter={comparePrevious && Boolean(previousPlan)}
                  />
                )}
              </div>

              {/* Design Version History */}
              {history.length > 0 && (
                <div className="rounded-2xl border border-[#E6DEC8] bg-white p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#926C15]">
                    <History size={14} /> Design Version History ({history.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {history.map((ver, idx) => (
                      <button
                        key={`${ver.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          setDraftPlan(null);
                          setHistoryIdx(idx);
                          tell(`Restored ${ver.versionLabel}`);
                        }}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                          idx === historyIdx && !draftPlan
                            ? 'border-[#926C15] bg-[#926C15] text-white'
                            : 'border-[#E6DEC8] bg-[#FFFFFF]/60 text-[#1C1710] hover:border-[#926C15]'
                        }`}
                      >
                        {ver.versionLabel}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {studioTab === 'estimation' && estimate && timeline && (
            <EstimationReport
              tier={tier}
              onChangeTier={setTier}
              estimate={estimate}
              customRates={customRates}
              onChangeRate={(id, val) => setCustomRates((prev) => ({ ...prev, [id]: val }))}
              onResetRates={() => setCustomRates({})}
              timeline={timeline}
              startDate={startDate}
              onChangeStartDate={setStartDate}
              weatherBufferDays={weatherBufferDays}
              onChangeWeatherBuffer={setWeatherBufferDays}
              workforceFactor={workforceFactor}
              onChangeWorkforceFactor={setWorkforceFactor}
            />
          )}

          {studioTab === 'expansion' && (
            <FutureExpansionPlanner
              basePlan={activePlan}
              brief={brief}
              tier={tier}
              onSaveExpansion={(exp) => void persistDesign(false, exp)}
            />
          )}
        </>
      )}
    </section>
  );
}
