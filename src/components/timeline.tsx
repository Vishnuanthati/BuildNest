'use client';

import { ArrowRight, CalendarDays, ChevronDown, Clock3, HardHat, Info } from 'lucide-react';
import { useState } from 'react';
import { BriefControl } from './brief-controls';
import { type Design, defaultSchedule, type ScheduleInput, schedule } from '@/lib/engine';
import {
  calculateConstructionTimeline11,
  type ConstructionBudgetReport,
  type StudioConfig,
} from '@/lib/studio-architect';

const formatInrShort = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));

export default function Timeline({
  design,
  other,
  onChange,
  config,
  budgetReport,
}: {
  design: Design;
  other: Design;
  onChange?: (s: ScheduleInput) => void;
  config?: StudioConfig;
  budgetReport?: ConstructionBudgetReport;
}) {
  const [input, setInput] = useState(defaultSchedule);
  const [compare, setCompare] = useState(false);
  const [expandedStage, setExpandedStage] = useState<string | null>('survey');

  const change = (p: Partial<ScheduleInput>) => {
    const next = { ...input, ...p };
    setInput(next);
    onChange?.(next);
  };

  let data;
  let alternative;
  let error = '';
  try {
    data = schedule(design, input);
    alternative = schedule(other, input);
  } catch (e) {
    error = (e as Error).message;
  }

  const stageTimeline =
    config && budgetReport ? calculateConstructionTimeline11(config, input, budgetReport) : null;

  return (
    <div className="timeline-panel space-y-5">
      <div className="section-heading">
        <div>
          <h2>Construction timeline</h2>
        </div>
        <CalendarDays size={26} />
      </div>

      <div className="notice">
        <Info size={16} /> Preliminary engineering estimates based on current configuration, not a
        contractor commitment. Approvals, design and contractor selection must precede site mobilization.
      </div>

      <div className="form-grid">
        <BriefControl schedule={input} onSchedule={change} />
        <label className="check-label">
          <input
            type="checkbox"
            checked={!!input.basement}
            onChange={(e) => change({ basement: e.target.checked })}
          />
          Basement excavation (demo allowance of 12–20 additional foundation days)
        </label>
        <label>
          Construction start
          <input
            type="date"
            value={input.start}
            onChange={(e) => change({ start: e.target.value })}
          />
        </label>
        <label>
          Working week
          <select
            value={input.workdays.length}
            onChange={(e) =>
              change({ workdays: e.target.value === '5' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6] })
            }
          >
            <option value="6">6 days · Monday–Saturday</option>
            <option value="5">5 days · Monday–Friday</option>
          </select>
        </label>
        <label>
          Construction method
          <select
            value={input.method}
            onChange={(e) => change({ method: e.target.value as ScheduleInput['method'] })}
          >
            <option>Conventional</option>
            <option>Precast</option>
          </select>
        </label>
        <label>
          Finish level
          <select
            value={input.finish}
            onChange={(e) => change({ finish: e.target.value as ScheduleInput['finish'] })}
          >
            <option>Standard</option>
            <option>Premium</option>
          </select>
        </label>
        <label>
          Material lead time (working days)
          <input
            type="number"
            min="0"
            max="365"
            value={input.lead}
            onChange={(e) => change({ lead: +e.target.value })}
          />
        </label>
        <label>
          Site constraint allowance (days)
          <input
            type="number"
            min="0"
            max="365"
            value={input.constraints}
            onChange={(e) => change({ constraints: +e.target.value })}
          />
        </label>
        <label className="span-two">
          Holiday dates (comma-separated YYYY-MM-DD)
          <input
            placeholder="2027-01-26, 2027-08-15"
            onBlur={(e) =>
              change({
                holidays: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
        </label>
      </div>

      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : (
        data &&
        alternative && (
          <>
            <div className="completion">
              <span>Estimated construction completion</span>
              <strong>
                {data.earliest} <ArrowRight size={18} /> {data.latest}
              </strong>
              <small>
                {data.totalMin}–{data.totalMax} working days · {data.builtUp.toFixed(0)} m² built-up ·{' '}
                {design.floors} floors
              </small>
            </div>

            <div className="milestones">
              <span>Design &amp; drawings — unscheduled</span>
              <span>Approvals — unscheduled</span>
              <span>Contractor selection — unscheduled</span>
            </div>

            <div className="gantt-header">
              <span>Construction phase</span>
              <div className="gantt-scale">
                <span>Working days from start</span>
                <span className="gantt-legend">Drives latest finish</span>
              </div>
            </div>

            {data.phases.map((p) => (
              <div className="gantt-row" key={p.id}>
                <div>
                  <b>{p.name}</b>
                  <small>
                    {p.min}–{p.max} days · {p.source}
                  </small>
                </div>
                <div className="gantt-track">
                  <div
                    title={`${p.startDate} – ${p.endDate}; dependencies: ${p.dependencies.join(', ') || 'none'}`}
                    className={p.critical ? 'critical' : ''}
                    style={{
                      marginLeft: `${(p.lateStart / data.totalMax) * 100}%`,
                      width: `${(p.max / data.totalMax) * 100}%`,
                    }}
                  >
                    {p.max}d
                  </div>
                </div>
              </div>
            ))}

            {/* Section 5: 11-Stage Construction Schedule & Weighted Roadmap */}
            {stageTimeline && (
              <div className="rounded-2xl border border-[#E6DEC8] bg-white p-4 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DEC8] pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#926C15]">
                      <Clock3 size={11} /> 11-Stage Execution Roadmap
                    </span>
                    <h3 className="!mb-0 !mt-1 text-base font-bold text-[#1C1710]">
                      Stage-Wise Schedule ({stageTimeline.totalDays} days · {stageTimeline.totalMonths}{' '}
                      months)
                    </h3>
                  </div>
                  <div className="text-right text-xs text-[#6B5E48]">
                    <span className="block font-semibold text-[#1C1710]">
                      Est. Completion: {stageTimeline.completionDate}
                    </span>
                    <span className="text-[11px] text-[#DBB42C]">
                      Actual on-site progress: 0% (Pre-construction concept)
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {stageTimeline.stages.map((st, idx) => {
                    const isOpen = expandedStage === st.id;
                    return (
                      <div
                        key={st.id}
                        className="rounded-xl border border-[#E6DEC8]/80 bg-[#FFFFFF]/35 px-3 py-2 text-xs transition hover:border-[#926C15]"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedStage(isOpen ? null : st.id)}
                          className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#926C15] text-[10px] font-bold text-white">
                              {idx + 1}
                            </span>
                            <div>
                              <strong className="text-[#1C1710]">{st.name}</strong>
                              <span className="ml-2 text-[11px] text-[#6B5E48]">
                                {st.days} days · {st.startDate} to {st.endDate}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 text-[11px]">
                            <span className="font-semibold text-[#926C15]">
                              Weight {st.weightPct}%
                            </span>
                            <span className="rounded-full bg-white px-2 py-0.5 font-bold text-[#1C1710]">
                              Cumulative {st.cumulativePct}%
                            </span>
                            <ChevronDown
                              size={14}
                              className={`text-[#6B5E48] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            />
                          </div>
                        </button>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DEC8]">
                          <div
                            className="h-full rounded-full bg-[#926C15] transition-all duration-500"
                            style={{ width: `${st.cumulativePct}%` }}
                          />
                        </div>

                        {isOpen && (
                          <div className="mt-2 grid grid-cols-1 gap-2 border-t border-[#E6DEC8]/70 pt-2 text-[11px] text-[#6B5E48] sm:grid-cols-3">
                            <p className="!m-0 sm:col-span-2">{st.details}</p>
                            <div className="space-y-0.5 sm:text-right">
                              <span className="block font-semibold text-[#1C1710]">
                                Est. Stage Cost: {formatInrShort(st.estimatedCostInr)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <HardHat size={11} className="text-[#926C15]" /> Crew ~{st.labourCount}{' '}
                                workers
                              </span>
                              {st.dependencies.length > 0 && (
                                <span className="block text-[10px]">
                                  Depends on: {st.dependencies.join(', ')}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="muted">
              Electrical/plumbing and finishing overlap after structure. Material procurement starts
              with site preparation. Critical activities use the upper duration bound.
            </p>

            <details>
              <summary>Contractor-provided duration ranges</summary>
              <div className="override-grid">
                {data.phases.map((p) => (
                  <label key={p.id}>
                    {p.name}
                    <div className="inline">
                      <input
                        aria-label={`${p.name} minimum days`}
                        type="number"
                        min="1"
                        value={input.overrides[p.id]?.[0] ?? p.min}
                        onChange={(e) =>
                          change({
                            overrides: {
                              ...input.overrides,
                              [p.id]: [+e.target.value, input.overrides[p.id]?.[1] ?? p.max],
                            },
                          })
                        }
                      />
                      <span>to</span>
                      <input
                        aria-label={`${p.name} maximum days`}
                        type="number"
                        min="1"
                        value={input.overrides[p.id]?.[1] ?? p.max}
                        onChange={(e) =>
                          change({
                            overrides: {
                              ...input.overrides,
                              [p.id]: [input.overrides[p.id]?.[0] ?? p.min, +e.target.value],
                            },
                          })
                        }
                      />
                    </div>
                  </label>
                ))}
              </div>
              <button className="text-button" onClick={() => change({ overrides: {} })}>
                Reset to demo assumptions
              </button>
            </details>

            <button className="button secondary" onClick={() => setCompare(!compare)}>
              Compare with {other.name}
            </button>

            {compare && (
              <div className="comparison-table">
                <table>
                  <thead>
                    <tr>
                      <th>Phase</th>
                      <th>{design.name}</th>
                      <th>{other.name}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.phases.map((p, i) => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>
                          {p.min}–{p.max} days
                        </td>
                        <td>
                          {alternative.phases[i].min}–{alternative.phases[i].max} days
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <th>Completion range</th>
                      <td>
                        {data.earliest} – {data.latest}
                      </td>
                      <td>
                        {alternative.earliest} – {alternative.latest}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
