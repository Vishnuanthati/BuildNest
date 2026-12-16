'use client';

import {
  AlertTriangle,
  BadgeCheck,
  Calculator,
  Hammer,
  HardHat,
  IndianRupee,
  Package,
} from 'lucide-react';
import type { ConstructionBudgetReport } from '@/lib/studio-architect';

const formatInr = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));

export default function ConstructionEstimates({
  report,
  maxBudgetInr,
  interiorSyncedFromStudio,
  onOpenInteriorStudio,
}: {
  report: ConstructionBudgetReport;
  maxBudgetInr: number;
  interiorSyncedFromStudio: boolean;
  onOpenInteriorStudio?: () => void;
}) {
  return (
    <div className="space-y-6 rounded-2xl border border-[#CFE3E0] bg-white p-5 shadow-xs">
      {/* Header + Highlighted Summary Card */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#CFE3E0] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4F2] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#0E8C84]">
            <Calculator size={12} /> Indicative Construction Estimate
          </span>
          <h2 className="!mb-1 !mt-2 text-2xl font-bold text-[#152423]">
            Construction Budget &amp; Resource Estimate
          </h2>
          <p className="!m-0 text-xs text-[#48605E]">
            Calculated dynamically from current plot area, {report.builtUpSqFt.toLocaleString('en-IN')}{' '}
            sq ft built-up area, {report.quality} finish tier, selected materials, and outdoor facilities.
          </p>
        </div>

        <div className="rounded-2xl border border-[#0E8C84]/30 bg-[#EAF4F2] px-4 py-3 text-right">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#0E8C84]">
            Total Estimated Budget
          </span>
          <strong className="text-2xl font-bold tracking-tight text-[#152423]">
            {formatInr(report.totalEstimatedBudgetInr)}
          </strong>
          <span className="mt-0.5 block text-xs font-medium text-[#48605E]">
            ₹{report.costPerSqFtInr.toLocaleString('en-IN')} / sq ft · {report.quality} Tier
          </span>
        </div>
      </div>

      {/* Budget vs Target Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
          report.isWithinMaxBudget
            ? 'border-[#0E8C84]/40 bg-[#EAF4F2]/70 text-[#152423]'
            : 'border-[#E85D4A] bg-[#E85D4A]/10 text-[#2B010B]'
        }`}
        role="status"
      >
        <span className="inline-flex items-center gap-2">
          {report.isWithinMaxBudget ? (
            <BadgeCheck size={16} className="shrink-0 text-[#0E8C84]" />
          ) : (
            <AlertTriangle size={16} className="shrink-0 text-[#E85D4A]" />
          )}
          {report.isWithinMaxBudget
            ? `Within your max budget target (${formatInr(maxBudgetInr)}). Remaining buffer: ${formatInr(report.budgetDifferenceInr)}.`
            : `Exceeds your max budget (${formatInr(maxBudgetInr)}) by ${formatInr(Math.abs(report.budgetDifferenceInr))}. Consider adjusting quality, built-up area, or facilities.`}
        </span>
        {onOpenInteriorStudio && (
          <button
            type="button"
            onClick={onOpenInteriorStudio}
            className="font-semibold text-[#0E8C84] underline-offset-2 hover:text-[#E85D4A] hover:underline"
          >
            {interiorSyncedFromStudio
              ? 'Edit Saved Interior Budget →'
              : 'Customize Interior Budget in Studio →'}
          </button>
        )}
      </div>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ['Plot Area', `${report.plotSqFt.toLocaleString('en-IN')} sq ft`],
          ['Built-Up Area', `${report.builtUpSqFt.toLocaleString('en-IN')} sq ft`],
          ['Material Cost', formatInr(report.estimatedMaterialCostInr)],
          ['Labour Cost', formatInr(report.estimatedLabourCostInr)],
          ['Interior Allowance', formatInr(report.interiorCostInr)],
          ['Contingency Reserve', formatInr(report.contingencyAmountInr)],
          ['Additional / Extra Costs', formatInr(report.estimatedAdditionalExpensesInr)],
          ['Landscaping Allocation', formatInr(report.landscapingCostInr)],
          ['Rate / sq ft', `₹${report.costPerSqFtInr.toLocaleString('en-IN')}`],
          [
            report.isWithinMaxBudget ? 'Budget Remaining' : 'Budget Shortage',
            formatInr(Math.abs(report.budgetDifferenceInr)),
          ],
        ].map(([label, val]) => (
          <div
            key={label}
            className="rounded-xl border border-[#CFE3E0] bg-[#EAF4F2]/40 px-3 py-2.5"
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#48605E]">
              {label}
            </span>
            <strong className="mt-0.5 block text-sm font-bold text-[#152423]">{val}</strong>
          </div>
        ))}
      </div>

      {/* 11-Category Construction Cost Breakdown */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="!m-0 flex items-center gap-2 text-base font-bold text-[#152423]">
            <IndianRupee size={16} className="text-[#0E8C84]" />
            Detailed Construction Cost Breakdown (11 Categories)
          </h3>
          <span className="text-xs font-semibold text-[#0E8C84]">Total 100% Allocation</span>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-[#CFE3E0] bg-[#EAF4F2]/30 p-4">
          {report.categories.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#152423]">{cat.label}</span>
                <span className="flex items-center gap-2.5">
                  <strong className="text-[#152423]">{formatInr(cat.amountInr)}</strong>
                  <span className="inline-block min-w-[44px] rounded-full bg-white px-2 py-0.5 text-center text-[11px] font-bold text-[#0E8C84]">
                    {cat.percentage}%
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#CFE3E0]">
                <div
                  className="h-full rounded-full bg-[#0E8C84] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(2, cat.percentage))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Side-by-Side Material & Labour Estimation Tables */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Material Estimation */}
        <div className="overflow-hidden rounded-2xl border border-[#CFE3E0]">
          <div className="flex items-center gap-2 border-b border-[#CFE3E0] bg-[#EAF4F2] px-4 py-3">
            <Package size={16} className="text-[#0E8C84]" />
            <h3 className="!m-0 text-sm font-bold text-[#152423]">Material Quantities &amp; Cost</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#CFE3E0] bg-white text-[10px] uppercase tracking-wider text-[#48605E]">
                <tr>
                  <th className="px-3 py-2">Material</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CFE3E0]/60">
                {report.materials.map((m) => (
                  <tr key={m.name} className="hover:bg-[#EAF4F2]/40">
                    <td className="px-3 py-2 font-medium text-[#152423]">{m.name}</td>
                    <td className="px-3 py-2 text-[#48605E]">
                      {m.quantity} {m.unit}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#152423]">
                      {formatInr(m.totalInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Labour Estimation */}
        <div className="overflow-hidden rounded-2xl border border-[#CFE3E0]">
          <div className="flex items-center gap-2 border-b border-[#CFE3E0] bg-[#EAF4F2] px-4 py-3">
            <HardHat size={16} className="text-[#0E8C84]" />
            <h3 className="!m-0 text-sm font-bold text-[#152423]">
              Workforce &amp; Labour Allocation
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#CFE3E0] bg-white text-[10px] uppercase tracking-wider text-[#48605E]">
                <tr>
                  <th className="px-3 py-2">Trade Role</th>
                  <th className="px-3 py-2">Crew × Days</th>
                  <th className="px-3 py-2">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CFE3E0]/60">
                {report.labour.map((l) => (
                  <tr key={l.role} className="hover:bg-[#EAF4F2]/40">
                    <td className="px-3 py-2 font-medium text-[#152423]">{l.role}</td>
                    <td className="px-3 py-2 text-[#48605E]">
                      {l.count} × {l.days}d
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#152423]">
                      {formatInr(l.totalInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <p className="!m-0 flex items-center gap-2 rounded-xl border border-[#CFE3E0] bg-[#EAF4F2]/40 px-3.5 py-2.5 text-[11px] text-[#48605E]">
        <Hammer size={14} className="shrink-0 text-[#0E8C84]" />
        {report.rateDisclosure}
      </p>
    </div>
  );
}
