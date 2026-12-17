'use client';

import { Expand, Minus, Plus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { type Design, type Feasibility, fit, geometry } from '@/lib/engine';
import {
  generateSynchronizedFloorPlan,
  type PositionedRoom2D,
  type StudioConfig,
} from '@/lib/studio-architect';

export default function PlotPlan({
  result: r,
  design,
  frontage = 'South',
  config,
  interactive = false,
  selectedFloorIndex,
  onSelectFloor,
  onRoomResize,
}: {
  result: Feasibility;
  design: Design;
  frontage?: string;
  config?: StudioConfig;
  interactive?: boolean;
  selectedFloorIndex?: number;
  onSelectFloor?: (floor: number) => void;
  onRoomResize?: (roomId: string, widthFt: number, depthFt: number) => void;
}) {
  const [localFloor, setLocalFloor] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const floorIdx = selectedFloorIndex ?? localFloor;
  const setFloor = (f: number) => {
    setLocalFloor(f);
    onSelectFloor?.(f);
  };

  const scale = Math.min(320 / r.width, 340 / r.depth);
  const w = r.width * scale;
  const d = r.depth * scale;
  const x = (520 - w) / 2;
  const y = 70;
  const g = geometry(r, design);
  const failed = fit(r, design) === 'Exceeds Checked Limits';

  const gWidthFt = g.width / 0.3048;
  const gDepthFt = g.depth / 0.3048;
  const planData = config
    ? generateSynchronizedFloorPlan(config, floorIdx, gWidthFt, gDepthFt)
    : null;

  const floorsTotal = config?.floors.count ?? design.floors;
  const activeRoom: PositionedRoom2D | undefined = planData?.rooms2D.find(
    (rm) => rm.id === selectedRoomId
  );

  const renderSvg = () => (
    <svg
      viewBox="0 0 520 540"
      role="img"
      aria-label={`Dimensioned plot ${r.width.toFixed(2)} by ${r.depth.toFixed(2)} metres. Road at ${frontage} frontage. Drawing coordinates follow frontage.`}
      className="plot-plan transition-transform duration-200"
      style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
    >
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="#d8e4ec" strokeWidth=".7" />
        </pattern>
        <pattern
          id="hatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0V6" stroke="#b2cdc9" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="520" height="540" fill="#f2f7fa" />
      <rect width="520" height="540" fill="url(#grid)" />

      {/* Compass */}
      <g
        transform={`translate(462 45) rotate(${{ South: 0, North: 180, East: 90, West: 270 }[frontage] ?? 0})`}
      >
        <path d="M0 -15L-6 4L0 0L6 4Z" fill="#203650" />
      </g>
      <text x="457" y="20" fill="#203650" fontSize="12">
        N
      </text>

      {/* Plot boundary */}
      <rect x={x} y={y} width={w} height={d} fill="url(#hatch)" stroke="#926C15" strokeWidth="2" />

      {/* Setback zone */}
      {r.footprint !== undefined && (
        <>
          <rect
            x={x + r.side! * scale}
            y={y + r.rear! * scale}
            width={r.buildWidth! * scale}
            height={r.buildDepth! * scale}
            fill="#e3f1ec"
            stroke="#A68336"
            strokeDasharray="6 5"
          />
          <text x="260" y={y + (r.rear! * scale) / 2 + 4} textAnchor="middle" fontSize="11" fill="#5C4A26">
            Rear {r.rear} m
          </text>
          <text x="260" y={y + d - (r.front! * scale) / 2 + 4} textAnchor="middle" fontSize="11" fill="#5C4A26">
            Front {r.front} m
          </text>
        </>
      )}

      {/* Private Garden strip when enabled */}
      {config?.outdoor.privateGarden && (
        <g>
          <rect
            x={x + 6}
            y={y + 6}
            width={Math.max(40, w - 12)}
            height={Math.max(18, (r.rear ?? 1.5) * scale * 0.72)}
            rx="4"
            fill="#a7d7b8"
            opacity="0.7"
          />
          <text x={x + 14} y={y + 20} fontSize="8.5" fontWeight="700" fill="#1e5638">
            PRIVATE GARDEN
          </text>
        </g>
      )}

      {/* Swimming Pool when enabled */}
      {config?.outdoor.swimmingPool && (
        <g>
          <rect
            x={x + w - 82}
            y={y + 8}
            width="70"
            height="32"
            rx={config.outdoor.poolShape === 'Plunge Lap' ? '12' : '3'}
            fill="#38bdf8"
            stroke="#0284c7"
            strokeWidth="2"
          />
          <text x={x + w - 47} y={y + 27} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#082f49">
            POOL ({config.outdoor.poolSizeFt.split(' ')[0]})
          </text>
        </g>
      )}

      {/* Parking Bay on frontage when enabled */}
      {config?.outdoor.carParking && (
        <g>
          <rect
            x={x + 10}
            y={y + d - Math.max(24, (r.front ?? 2) * scale * 0.85)}
            width="64"
            height="28"
            rx="3"
            fill="#dbe4ea"
            stroke="#6B5E48"
            strokeDasharray="3 2"
          />
          <text
            x={x + 42}
            y={y + d - Math.max(24, (r.front ?? 2) * scale * 0.85) + 17}
            textAnchor="middle"
            fontSize="8"
            fontWeight="700"
            fill="#1C1710"
          >
            PARKING ×{config.outdoor.parkingSpaces}
          </text>
        </g>
      )}

      {/* Main Building Footprint */}
      <rect
        x={x + g.x * scale}
        y={y + g.y * scale}
        width={g.width * scale}
        height={g.depth * scale}
        fill={failed ? '#edc4bc' : '#FFFFFF'}
        stroke={failed ? '#bb5745' : '#926C15'}
        strokeWidth="2.4"
      />

      {/* Synchronized Room Partitions from StudioConfig */}
      {planData ? (
        <g>
          {planData.rooms2D.map((rm) => {
            const rx = x + g.x * scale + (rm.xFt / gWidthFt) * (g.width * scale);
            const ry = y + g.y * scale + (rm.yFt / gDepthFt) * (g.depth * scale);
            const rw = Math.max(18, (rm.widthFt / gWidthFt) * (g.width * scale));
            const rd = Math.max(18, (rm.depthFt / gDepthFt) * (g.depth * scale));
            const isSel = rm.id === selectedRoomId;
            return (
              <g
                key={rm.id}
                onClick={interactive ? () => setSelectedRoomId(rm.id) : undefined}
                style={{ cursor: interactive ? 'pointer' : 'default' }}
              >
                <rect
                  x={rx + 1}
                  y={ry + 1}
                  width={Math.max(10, rw - 2)}
                  height={Math.max(10, rd - 2)}
                  fill={isSel ? '#E6DEC8' : rm.type === 'Kitchen' ? '#fef3c7' : rm.type.includes('bathroom') ? '#e0f2fe' : '#FFFFFF'}
                  stroke={isSel ? '#DBB42C' : '#926C15'}
                  strokeWidth={isSel ? '1.8' : '1'}
                />
                {/* Door swing arc */}
                <path
                  d={`M${rx + 4} ${ry + rd - 1} A 8 8 0 0 1 ${rx + 12} ${ry + rd - 9}`}
                  fill="none"
                  stroke="#926C15"
                  strokeWidth="0.9"
                />
                {/* Window tick */}
                <line
                  x1={rx + rw * 0.3}
                  y1={ry + 1}
                  x2={rx + rw * 0.7}
                  y2={ry + 1}
                  stroke="#0284c7"
                  strokeWidth="2"
                />
                <text
                  x={rx + rw / 2}
                  y={ry + rd / 2 - 2}
                  textAnchor="middle"
                  fontSize="7.8"
                  fontWeight="700"
                  fill="#1C1710"
                >
                  {rm.label.length > 13 ? rm.label.slice(0, 12) + '…' : rm.label}
                </text>
                <text
                  x={rx + rw / 2}
                  y={ry + rd / 2 + 8}
                  textAnchor="middle"
                  fontSize="6.8"
                  fill="#6B5E48"
                >
                  {rm.widthFt}×{rm.depthFt}&apos; ({rm.areaSqFt} sf)
                </text>
              </g>
            );
          })}
          {/* Staircase symbol */}
          <g transform={`translate(${x + (g.x + g.width) * scale - 24}, ${y + g.y * scale + 6})`}>
            <rect width="18" height="24" fill="#ffffff" stroke="#5C4A26" strokeWidth="1" />
            {[4, 8, 12, 16, 20].map((sy) => (
              <line key={sy} x1="0" y1={sy} x2="18" y2={sy} stroke="#5C4A26" strokeWidth="0.8" />
            ))}
          </g>
        </g>
      ) : (
        <>
          <path
            d={`M${x + g.x * scale} ${y + (g.y + g.depth * 0.6) * scale}h${g.width * scale}M${x + (g.x + g.width * 0.52) * scale} ${y + g.y * scale}v${g.depth * 0.6 * scale}`}
            stroke="#B58922"
          />
          <text x="260" y={y + d / 2} textAnchor="middle" fontSize="15" fill="#1a3c49">
            {design.name}
          </text>
          <text x="260" y={y + d / 2 + 22} textAnchor="middle" fontSize="12" fill="#1a3c49">
            {g.width.toFixed(1)} × {g.depth.toFixed(1)} m
          </text>
        </>
      )}

      {/* Plot dimension callouts */}
      <path d={`M${x} 47H${x + w}M${x} 42V52M${x + w} 42V52`} stroke="#41576e" />
      <text x="260" y="38" textAnchor="middle" fontSize="13">
        {r.width.toFixed(2)} m
      </text>
      <path d={`M${x - 25} ${y}V${y + d}M${x - 30} ${y}h10M${x - 30} ${y + d}h10`} stroke="#41576e" />
      <text transform={`translate(${x - 34} ${y + d / 2}) rotate(-90)`} textAnchor="middle" fontSize="13">
        {r.depth.toFixed(2)} m
      </text>

      {/* Road frontage */}
      <rect x="35" y={y + d + 14} width="450" height="48" rx="4" fill="#64788d" />
      <path d={`M40 ${y + d + 38}H480`} stroke="white" strokeDasharray="17 10" />
      <text x="260" y={y + d + 82} textAnchor="middle" fontSize="12" fill="#3b526b">
        {frontage} frontage · {r.road.toFixed(2)} m road · Floor {floorIdx === 0 ? 'Ground' : floorIdx}
      </text>
      <text x="260" y="524" textAnchor="middle" fontSize="10.5" fill="#526277">
        Synchronized concept plan ({g.width.toFixed(1)} × {g.depth.toFixed(1)} m footprint) · Not a structural permit drawing
      </text>
    </svg>
  );

  if (!interactive) {
    return renderSvg();
  }

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[#FFFFFF] p-5'
          : 'flex h-full w-full flex-col'
      }
    >
      {/* Top Interactive Controls */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1">
          {Array.from({ length: floorsTotal }, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setFloor(idx)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                floorIdx === idx
                  ? 'bg-[#926C15] text-white'
                  : 'border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]'
              }`}
            >
              {idx === 0 ? 'Ground Floor' : `Floor ${idx}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out 2D plan"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            className="rounded-lg border border-[#E6DEC8] bg-white p-1.5 text-[#1C1710] hover:border-[#926C15]"
          >
            <Minus size={13} />
          </button>
          <span className="min-w-10 text-center text-[11px] font-bold text-[#1C1710]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in 2D plan"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="rounded-lg border border-[#E6DEC8] bg-white p-1.5 text-[#1C1710] hover:border-[#926C15]"
          >
            <Plus size={13} />
          </button>
          <button
            type="button"
            aria-label="Reset 2D zoom"
            onClick={() => setZoom(1)}
            className="rounded-lg border border-[#E6DEC8] bg-white p-1.5 text-[#6B5E48] hover:text-[#926C15]"
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            aria-label={fullscreen ? 'Exit 2D fullscreen' : 'Fullscreen 2D plan'}
            onClick={() => setFullscreen((f) => !f)}
            className="rounded-lg border border-[#E6DEC8] bg-white px-2 py-1 text-[11px] font-semibold text-[#1C1710] hover:border-[#926C15]"
          >
            <Expand size={13} className="inline mr-1" />
            {fullscreen ? 'Exit' : 'Fullscreen'}
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto rounded-xl border border-[#E6DEC8] bg-[#f2f7fa]">
        {renderSvg()}
      </div>

      {activeRoom && onRoomResize && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#926C15]/40 bg-white px-3 py-2 text-xs">
          <span>
            Editing <strong>{activeRoom.label}</strong> ({activeRoom.widthFt} × {activeRoom.depthFt}{' '}
            ft)
          </span>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1 text-[11px]">
              Width
              <input
                type="number"
                min="4"
                max="30"
                step=".5"
                value={activeRoom.widthFt}
                onChange={(e) =>
                  onRoomResize(activeRoom.id, +e.target.value || activeRoom.widthFt, activeRoom.depthFt)
                }
                className="!w-16 !px-1.5 !py-0.5 text-xs"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[11px]">
              Depth
              <input
                type="number"
                min="4"
                max="30"
                step=".5"
                value={activeRoom.depthFt}
                onChange={(e) =>
                  onRoomResize(activeRoom.id, activeRoom.widthFt, +e.target.value || activeRoom.depthFt)
                }
                className="!w-16 !px-1.5 !py-0.5 text-xs"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
