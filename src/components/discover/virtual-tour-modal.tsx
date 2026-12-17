'use client';

import { Compass, Eye, Maximize2, RotateCw, X } from 'lucide-react';
import { useState } from 'react';
import type { DiscoverProperty } from '@/lib/discover-types';

const TOUR_VIEWS = [
  { id: 'front', label: '0° Front Elevation', pan: '0%' },
  { id: 'east', label: '90° Courtyard & Access', pan: '35%' },
  { id: 'rear', label: '180° Garden & Rear', pan: '65%' },
  { id: 'west', label: '270° Surroundings', pan: '100%' },
];

export default function VirtualTourModal({
  property,
  onClose,
}: {
  property: DiscoverProperty;
  onClose: () => void;
}) {
  const [angleIdx, setAngleIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const activeAngle = TOUR_VIEWS[angleIdx];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal !max-w-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={`360-degree virtual tour for ${property.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="close-modal" aria-label="Close virtual tour" onClick={onClose}>
          <X size={18} />
        </button>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-bold text-[#926C15]">
            <Eye size={12} /> 360° VIRTUAL TOUR PREVIEW
          </span>
          {property.sample && (
            <span className="rounded-full bg-[#926C15] px-2.5 py-0.5 text-[10px] font-semibold text-white">
              Illustrative Sample Tour
            </span>
          )}
        </div>

        <h2 className="!mb-1 !text-xl">{property.name}</h2>
        <p className="muted !mt-0 !mb-4 text-xs">
          {property.locality}, {property.district} · {property.facing} facing ·{' '}
          {property.area.toLocaleString('en-IN')} sq ft
        </p>

        <div className="relative h-64 overflow-hidden rounded-2xl border border-[#E6DEC8] bg-[#76550F] sm:h-80">
          <img
            src={property.image}
            alt={`${property.name} ${activeAngle.label}`}
            className="h-full w-full object-cover transition-all duration-500"
            style={{
              objectPosition: `${activeAngle.pan} center`,
              transform: zoomed ? 'scale(1.22)' : 'scale(1.04)',
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#634509]/75 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 backdrop-blur-sm">
              <Compass size={13} className="text-[#926C15]" />
              {activeAngle.label}
            </span>
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 font-semibold text-[#1C1710] shadow-sm transition hover:bg-[#FFFFFF]"
            >
              <Maximize2 size={12} />
              {zoomed ? 'Reset zoom' : 'Zoom in'}
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {TOUR_VIEWS.map((view, idx) => (
              <button
                key={view.id}
                type="button"
                onClick={() => setAngleIdx(idx)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  idx === angleIdx
                    ? 'border-[#926C15] bg-[#926C15] text-white'
                    : 'border-[#E6DEC8] bg-[#FFFFFF] text-[#1C1710] hover:border-[#926C15]'
                }`}
              >
                <RotateCw size={11} />
                {view.label}
              </button>
            ))}
          </div>
          {property.virtualTourUrl && (
            <a
              href={property.virtualTourUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-[#926C15] underline-offset-2 hover:text-[#DBB42C] hover:underline"
            >
              Open tour reference ↗
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
