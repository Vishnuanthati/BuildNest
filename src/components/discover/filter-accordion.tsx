'use client';

import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export function FilterAccordion({
  id,
  title,
  icon,
  expanded,
  activeCount,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  icon: ReactNode;
  expanded: boolean;
  activeCount: number;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#E6DEC8] bg-white transition-colors hover:border-[#926C15]/50">
      <button
        type="button"
        id={`${id}-trigger`}
        aria-expanded={expanded}
        aria-controls={`${id}-panel`}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <span className="flex items-center gap-2 text-[13px] font-semibold text-[#1C1710]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#926C15]">
            {icon}
          </span>
          <span>{title}</span>
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#926C15] px-1.5 text-[10px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#6B5E48] transition-transform duration-200 ${
            expanded ? 'rotate-180 text-[#926C15]' : ''
          }`}
        />
      </button>

      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        className={`discover-accordion-grid ${expanded ? 'open' : ''}`}
      >
        <div className="discover-accordion-inner">
          <div className="space-y-3 border-t border-[#E6DEC8]/70 px-3.5 py-3">{children}</div>
        </div>
      </div>
    </div>
  );
}
