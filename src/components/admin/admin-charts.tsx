'use client';

import { useState } from 'react';

const GOLD_PALETTE = [
  '#926C15',
  '#DBB42C',
  '#76550F',
  '#B6891E',
  '#1C1710',
  '#5C4A26',
  '#EDC531',
  '#2E7D5B',
];

export function GoldBarChart({
  data,
  height = 210,
  valuePrefix = '',
  valueSuffix = '',
}: {
  data: Array<{ label: string; value: number }>;
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-[#6B5E48]">
        No records available for selected period.
      </div>
    );
  }
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full">
      <div className="flex items-end gap-2.5 pt-6" style={{ height }}>
        {data.map((item, idx) => {
          const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
          const hovered = hoverIdx === idx;
          return (
            <div
              key={`${item.label}-${idx}`}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end"
            >
              <div
                className={`mb-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                  hovered
                    ? 'bg-[#16120B] text-[#FAD643] shadow-md'
                    : 'text-[#4F4535]'
                }`}
              >
                {valuePrefix}
                {item.value.toLocaleString('en-IN')}
                {valueSuffix}
              </div>
              <div
                style={{
                  height: `${pct}%`,
                  background: hovered
                    ? 'linear-gradient(180deg, #FAD643 0%, #926C15 100%)'
                    : 'linear-gradient(180deg, #DBB42C 0%, #926C15 100%)',
                }}
                className="w-full max-w-[44px] rounded-t-lg border border-[#76550F]/20 transition-all duration-300"
              />
              <span
                title={item.label}
                className="mt-2 w-full truncate text-center text-[11px] font-medium text-[#6B5E48]"
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GoldAreaLineChart({
  data,
  series,
  height = 220,
}: {
  data: Array<Record<string, any>>;
  series: Array<{ key: string; label: string; color: string }>;
  height?: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-[#6B5E48]">
        No time-series data for selected range.
      </div>
    );
  }

  const width = 560;
  const padX = 34;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const allValues = data.flatMap((d) => series.map((s) => Number(d[s.key] || 0)));
  const maxVal = Math.max(1, ...allValues);

  const getX = (i: number) =>
    data.length === 1 ? padX + plotW / 2 : padX + (i / (data.length - 1)) * plotW;
  const getY = (val: number) => padY + plotH - (val / maxVal) * plotH;

  return (
    <div className="w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F4535]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <div className="rounded-md border border-[#E6DEC8] bg-[#F5EFE0] px-2.5 py-1 text-[11px] font-semibold text-[#1C1710]">
            {data[hoverIdx].label}:{' '}
            {series.map((s) => `${s.label} ${data[hoverIdx][s.key] ?? 0}`).join(' · ')}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Trend analytics chart"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padY + plotH * (1 - frac);
          return (
            <g key={frac}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#E6DEC8" strokeDasharray="3 3" />
              <text x={4} y={y + 3} fontSize="10" fill="#6B5E48">
                {Math.round(maxVal * frac)}
              </text>
            </g>
          );
        })}

        {series.map((s, sIdx) => {
          const pts = data.map((d, i) => `${getX(i)},${getY(Number(d[s.key] || 0))}`).join(' ');
          const areaPts = `${getX(0)},${padY + plotH} ${pts} ${getX(data.length - 1)},${padY + plotH}`;
          return (
            <g key={s.key}>
              {sIdx === 0 && (
                <polygon points={areaPts} fill={s.color} fillOpacity="0.12" />
              )}
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pts}
              />
              {data.map((d, i) => (
                <circle
                  key={`${s.key}-${i}`}
                  cx={getX(i)}
                  cy={getY(Number(d[s.key] || 0))}
                  r={hoverIdx === i ? 5 : 3.5}
                  fill="#FFFFFF"
                  stroke={s.color}
                  strokeWidth="2.2"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              ))}
            </g>
          );
        })}

        {data.map((d, i) => (
          <text
            key={`lbl-${i}`}
            x={getX(i)}
            y={height - 4}
            textAnchor="middle"
            fontSize="10"
            fill="#6B5E48"
          >
            {d.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function GoldDonutChart({
  data,
  centerLabel = 'Total',
}: {
  data: Array<{ label: string; value: number; color?: string }>;
  centerLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#F5EFE0" strokeWidth="18" />
          {total > 0 &&
            data.map((d, idx) => {
              const frac = d.value / total;
              const dash = frac * circumference;
              const strokeOffset = -offsetAcc;
              offsetAcc += dash;
              const color = d.color || GOLD_PALETTE[idx % GOLD_PALETTE.length];
              return (
                <circle
                  key={d.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={hoverIdx === idx ? 21 : 18}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={strokeOffset}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B5E48]">
            {hoverIdx !== null ? data[hoverIdx]?.label : centerLabel}
          </span>
          <strong className="text-lg font-bold text-[#1C1710]">
            {hoverIdx !== null ? data[hoverIdx]?.value : total}
          </strong>
        </div>
      </div>

      <div className="flex-1 space-y-1.5 w-full">
        {data.map((d, idx) => {
          const color = d.color || GOLD_PALETTE[idx % GOLD_PALETTE.length];
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs transition hover:bg-[#F5EFE0]"
            >
              <span className="flex items-center gap-2 font-medium text-[#1C1710]">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: color }} />
                <span className="truncate max-w-[140px]">{d.label}</span>
              </span>
              <span className="font-semibold text-[#4F4535]">
                {d.value} <span className="text-[#6B5E48]">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DualProgressComparisonChart({
  data,
}: {
  data: Array<{ label: string; planned: number; actual: number }>;
}) {
  if (!data.length) {
    return (
      <div className="py-8 text-center text-xs text-[#6B5E48]">
        No construction projects tracked yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.label} className="rounded-lg border border-[#E6DEC8] bg-[#FBF8F1] p-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1C1710]">
            <span>{item.label}</span>
            <span className="text-[11px] text-[#4F4535]">
              Planned <strong>{item.planned}%</strong> · Verified Actual{' '}
              <strong className="text-[#926C15]">{item.actual}%</strong>
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6DEC8]">
              <div
                className="h-full rounded-full bg-[#6B5E48]"
                style={{ width: `${Math.min(100, Math.max(0, item.planned))}%` }}
              />
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6DEC8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#926C15] to-[#DBB42C]"
                style={{ width: `${Math.min(100, Math.max(0, item.actual))}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
