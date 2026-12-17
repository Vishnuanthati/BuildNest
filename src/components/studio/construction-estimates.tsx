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
    <div className="space-y-6 rounded-2xl border border-[#E6DEC8] bg-white p-5 shadow-xs">
      {/* Header + Highlighted Summary Card */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6DEC8] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#926C15]">
            <Calculator size={12} /> Indicative Construction Estimate
          </span>
          <h2 className="!mb-1 !mt-2 text-2xl font-bold text-[#1C1710]">
            Construction Budget &amp; Resource Estimate
          </h2>
          <p className="!m-0 text-xs text-[#6B5E48]">
            Calculated dynamically from current plot area, {report.builtUpSqFt.toLocaleString('en-IN')}{' '}
            sq ft built-up area, {report.quality} finish tier, selected materials, and outdoor facilities.
          </p>
        </div>

        <div className="rounded-2xl border border-[#926C15]/30 bg-[#FFFFFF] px-4 py-3 text-right">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#926C15]">
            Total Estimated Budget
          </span>
          <strong className="text-2xl font-bold tracking-tight text-[#1C1710]">
            {formatInr(report.totalEstimatedBudgetInr)}
          </strong>
          <span className="mt-0.5 block text-xs font-medium text-[#6B5E48]">
            ₹{report.costPerSqFtInr.toLocaleString('en-IN')} / sq ft · {report.quality} Tier
          </span>
        </div>
      </div>

      {/* Budget vs Target Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
          report.isWithinMaxBudget
            ? 'border-[#926C15]/40 bg-[#FFFFFF]/70 text-[#1C1710]'
            : 'border-[#DBB42C] bg-[#DBB42C]/10 text-[#1C1710]'
        }`}
        role="status"
      >
        <span className="inline-flex items-center gap-2">
          {report.isWithinMaxBudget ? (
            <BadgeCheck size={16} className="shrink-0 text-[#926C15]" />
          ) : (
            <AlertTriangle size={16} className="shrink-0 text-[#DBB42C]" />
          )}
          {report.isWithinMaxBudget
            ? `Within your max budget target (${formatInr(maxBudgetInr)}). Remaining buffer: ${formatInr(report.budgetDifferenceInr)}.`
            : `Exceeds your max budget (${formatInr(maxBudgetInr)}) by ${formatInr(Math.abs(report.budgetDifferenceInr))}. Consider adjusting quality, built-up area, or facilities.`}
        </span>
        {onOpenInteriorStudio && (
          <button
            type="button"
            onClick={onOpenInteriorStudio}
            className="font-semibold text-[#926C15] underline-offset-2 hover:text-[#DBB42C] hover:underline"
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
            className="rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/40 px-3 py-2.5"
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B5E48]">
              {label}
            </span>
            <strong className="mt-0.5 block text-sm font-bold text-[#1C1710]">{val}</strong>
          </div>
        ))}
      </div>

      {/* 11-Category Construction Cost Breakdown */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="!m-0 flex items-center gap-2 text-base font-bold text-[#1C1710]">
            <IndianRupee size={16} className="text-[#926C15]" />
            Detailed Construction Cost Breakdown (11 Categories)
          </h3>
          <span className="text-xs font-semibold text-[#926C15]">Total 100% Allocation</span>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF]/30 p-4">
          {report.categories.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1C1710]">{cat.label}</span>
                <span className="flex items-center gap-2.5">
                  <strong className="text-[#1C1710]">{formatInr(cat.amountInr)}</strong>
                  <span className="inline-block min-w-[44px] rounded-full bg-white px-2 py-0.5 text-center text-[11px] font-bold text-[#926C15]">
                    {cat.percentage}%
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6DEC8]">
                <div
                  className="h-full rounded-full bg-[#926C15] transition-all duration-500"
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
        <div className="overflow-hidden rounded-2xl border border-[#E6DEC8]">
          <div className="flex items-center gap-2 border-b border-[#E6DEC8] bg-[#FFFFFF] px-4 py-3">
            <Package size={16} className="text-[#926C15]" />
            <h3 className="!m-0 text-sm font-bold text-[#1C1710]">Material Quantities &amp; Cost</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E6DEC8] bg-white text-[10px] uppercase tracking-wider text-[#6B5E48]">
                <tr>
                  <th className="px-3 py-2">Material</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC8]/60">
                {report.materials.map((m) => (
                  <tr key={m.name} className="hover:bg-[#FFFFFF]/40">
                    <td className="px-3 py-2 font-medium text-[#1C1710]">{m.name}</td>
                    <td className="px-3 py-2 text-[#6B5E48]">
                      {m.quantity} {m.unit}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#1C1710]">
                      {formatInr(m.totalInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Labour Estimation */}
        <div className="overflow-hidden rounded-2xl border border-[#E6DEC8]">
          <div className="flex items-center gap-2 border-b border-[#E6DEC8] bg-[#FFFFFF] px-4 py-3">
            <HardHat size={16} className="text-[#926C15]" />
            <h3 className="!m-0 text-sm font-bold text-[#1C1710]">
              Workforce &amp; Labour Allocation
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E6DEC8] bg-white text-[10px] uppercase tracking-wider text-[#6B5E48]">
                <tr>
                  <th className="px-3 py-2">Trade Role</th>
                  <th className="px-3 py-2">Crew × Days</th>
                  <th className="px-3 py-2">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC8]/60">
                {report.labour.map((l) => (
                  <tr key={l.role} className="hover:bg-[#FFFFFF]/40">
                    <td className="px-3 py-2 font-medium text-[#1C1710]">{l.role}</td>
                    <td className="px-3 py-2 text-[#6B5E48]">
                      {l.count} × {l.days}d
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#1C1710]">
                      {formatInr(l.totalInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <p className="!m-0 flex items-center gap-2 rounded-xl border border-[#E6DEC8] bg-[#FFFFFF]/40 px-3.5 py-2.5 text-[11px] text-[#6B5E48]">
        <Hammer size={14} className="shrink-0 text-[#926C15]" />
        {report.rateDisclosure}
      </p>
    </div>
  );
}
