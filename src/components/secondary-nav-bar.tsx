'use client';

import type React from 'react';

export interface SecondaryNavTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export default function SecondaryNavBar({
  ariaLabel,
  tabs,
  activeId,
  onSelect,
}: {
  ariaLabel: string;
  tabs: readonly SecondaryNavTab[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="w-full border-b border-[#E6DEC8] bg-white/95 backdrop-blur-sm">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="mx-auto flex max-w-[1400px] flex-nowrap items-center gap-2 overflow-x-auto px-4 sm:gap-4 sm:px-6 lg:px-8"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(tab.id)}
              className={`group relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-t-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 sm:px-5 ${
                isActive
                  ? 'bg-[#FBF7EC] font-semibold text-[#926C15]'
                  : 'text-[#6B5E48] hover:bg-[#FAF7F0] hover:text-[#1C1710]'
              }`}
            >
              {tab.icon && (
                <span
                  className={`transition-colors duration-200 ${
                    isActive ? 'text-[#926C15]' : 'text-[#6B5E48] group-hover:text-[#926C15]'
                  }`}
                >
                  {tab.icon}
                </span>
              )}
              <span>{tab.label}</span>
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 right-0 h-[3px] origin-left rounded-t-full transition-transform duration-200 ${
                  isActive
                    ? 'scale-x-100 bg-[#926C15]'
                    : 'scale-x-0 bg-[#DBB42C] group-hover:scale-x-100'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
