'use client';

import { useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GeneratedBuildingPlan, PlanRoom, RoomKind } from '@/lib/design-studio';

const ROOM_FILL: Record<RoomKind, string> = {
  living: '#FFFFFF',
  kitchen: '#FDF3E7',
  dining: '#FAF1E4',
  bedroom: '#EEF2F9',
  bathroom: '#E6F1F5',
  office: '#F2EEF9',
  staircase: '#EAECEF',
  parking: '#E4E8EA',
  balcony: '#E5F4EC',
  garden: '#DCEFE0',
  commercial: '#FFFFFF',
  lobby: '#FFFFFF',
};

function renderOpening(room: PlanRoom, scale: number, ox: number, oy: number) {
  return room.openings.map((op) => {
    const rx = ox + room.xFt * scale;
    const ry = oy + room.yFt * scale;
    const rw = room.widthFt * scale;
    const rd = room.depthFt * scale;
    const len = op.widthFt * scale;

    let x = rx + rw * op.offsetPct;
    let y = ry;
    let horizontal = true;

    if (op.wall === 'south') {
      x = rx + rw * op.offsetPct - len / 2;
      y = ry + rd;
      horizontal = true;
    } else if (op.wall === 'north') {
      x = rx + rw * op.offsetPct - len / 2;
      y = ry;
      horizontal = true;
    } else if (op.wall === 'east') {
      x = rx + rw;
      y = ry + rd * op.offsetPct - len / 2;
      horizontal = false;
    } else {
      x = rx;
      y = ry + rd * op.offsetPct - len / 2;
      horizontal = false;
    }

    if (op.kind === 'window') {
      return horizontal ? (
        <g key={op.id}>
          <rect x={x} y={y - 2.5} width={len} height={5} fill="#FFFFFF" stroke="#926C15" strokeWidth="1.2" />
          <line x1={x} y1={y} x2={x + len} y2={y} stroke="#926C15" strokeWidth="1" />
        </g>
      ) : (
        <g key={op.id}>
          <rect x={x - 2.5} y={y} width={5} height={len} fill="#FFFFFF" stroke="#926C15" strokeWidth="1.2" />
          <line x1={x} y1={y} x2={x} y2={y + len} stroke="#926C15" strokeWidth="1" />
        </g>
      );
    }

    // Door with swing arc
    return horizontal ? (
      <g key={op.id}>
        <line x1={x} y1={y} x2={x + len} y2={y} stroke="#FFFFFF" strokeWidth="4" />
        <line x1={x} y1={y} x2={x} y2={y - len * 0.85} stroke="#DBB42C" strokeWidth="1.4" />
        <path
          d={`M ${x} ${y - len * 0.85} A ${len * 0.85} ${len * 0.85} 0 0 1 ${x + len * 0.85} ${y}`}
          fill="none"
          stroke="#DBB42C"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
      </g>
    ) : (
      <g key={op.id}>
        <line x1={x} y1={y} x2={x} y2={y + len} stroke="#FFFFFF" strokeWidth="4" />
        <line x1={x} y1={y} x2={x + len * 0.85} y2={y} stroke="#DBB42C" strokeWidth="1.4" />
        <path
          d={`M ${x + len * 0.85} ${y} A ${len * 0.85} ${len * 0.85} 0 0 1 ${x} ${y + len * 0.85}`}
          fill="none"
          stroke="#DBB42C"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
      </g>
    );
  });
}

export default function FloorPlan2D({
  plan,
  selectedFloor,
  onSelectFloor,
  selectedRoomId,
  onSelectRoom,
  titlePrefix,
}: {
  plan: GeneratedBuildingPlan;
  selectedFloor: number;
  onSelectFloor: (floor: number) => void;
  selectedRoomId?: string | null;
  onSelectRoom?: (roomId: string) => void;
  titlePrefix?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const svgW = 760;
  const svgH = 620;
  const scale = Math.min((svgW - 180) / plan.plotWidthFt, (svgH - 170) / plan.plotLengthFt);
  const plotPxW = plan.plotWidthFt * scale;
  const plotPxD = plan.plotLengthFt * scale;
  const ox = (svgW - plotPxW) / 2;
  const oy = 70;

  const floorRooms = plan.rooms.filter((r) => r.floor === selectedFloor);
  const northRotation =
    ({ South: 0, North: 180, East: 90, West: 270 } as Record<string, number>)[plan.facing] ?? 0;

  function downloadSvg() {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${plan.versionLabel.replace(/[^a-z0-9-_]+/gi, '_')}-floor-${selectedFloor + 1}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className="flex flex-col overflow-hidden rounded-2xl border border-[#E6DEC8] bg-white shadow-sm"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DEC8] bg-[#FFFFFF]/65 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {titlePrefix && (
            <span className="mr-1 rounded-full bg-[#926C15] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {titlePrefix}
            </span>
          )}
          {Array.from({ length: plan.floors }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSelectFloor(i)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                selectedFloor === i
                  ? 'bg-[#926C15] text-white shadow-xs'
                  : 'border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]'
              }`}
            >
              {i === 0 ? 'Floor 1 (Ground)' : `Floor ${i + 1}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(2))))}
            aria-label="Zoom in floor plan"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15] hover:text-[#926C15]"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.2).toFixed(2))))}
            aria-label="Zoom out floor plan"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15] hover:text-[#926C15]"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Reset pan and zoom"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15] hover:text-[#926C15]"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="Toggle 2D fullscreen"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15] hover:text-[#926C15]"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6DEC8] bg-white px-2.5 text-xs font-semibold text-[#926C15] hover:border-[#926C15] hover:bg-[#FFFFFF]"
          >
            <Download size={14} />
            SVG
          </button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Canvas */}
      <div
        className={`relative overflow-hidden bg-[#FFFFFF] ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onWheel={(e) => {
          e.preventDefault();
          setZoom((z) =>
            Math.max(0.65, Math.min(2.6, Number((z + (e.deltaY < 0 ? 0.12 : -0.12)).toFixed(2))))
          );
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('[data-room-id]')) return;
          setDragging(true);
          dragOriginRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
        }}
        onPointerMove={(e) => {
          if (!dragging || !dragOriginRef.current) return;
          setPan({
            x: e.clientX - dragOriginRef.current.x,
            y: e.clientY - dragOriginRef.current.y,
          });
        }}
        onPointerUp={() => {
          setDragging(false);
          dragOriginRef.current = null;
        }}
        onPointerLeave={() => {
          setDragging(false);
          dragOriginRef.current = null;
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`2D floor plan for Floor ${selectedFloor + 1}`}
          className="h-[460px] w-full select-none sm:h-[520px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 0.16s ease-out',
          }}
        >
          <defs>
            <pattern id="fp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 H 0 V 20" fill="none" stroke="#DCE8E7" strokeWidth="0.7" />
            </pattern>
            <pattern id="fp-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M 0 0 V 8" stroke="#E6DEC8" strokeWidth="1.5" />
            </pattern>
          </defs>

          <rect width={svgW} height={svgH} fill="#FFFFFF" />
          <rect width={svgW} height={svgH} fill="url(#fp-grid)" />

          {/* North Compass */}
          <g transform={`translate(${svgW - 54} 46) rotate(${northRotation})`}>
            <circle r="18" fill="#FFFFFF" stroke="#E6DEC8" />
            <path d="M 0 -12 L -5 5 L 0 1 L 5 5 Z" fill="#926C15" />
          </g>
          <text x={svgW - 58} y="20" fontSize="11" fontWeight="700" fill="#1C1710">
            N
          </text>

          {/* Plot Boundary & Open Yard Hatch */}
          <rect
            x={ox}
            y={oy}
            width={plotPxW}
            height={plotPxD}
            fill="url(#fp-hatch)"
            stroke="#1C1710"
            strokeWidth="2.2"
          />

          {/* Top & Side Plot Dimensions */}
          <path d={`M ${ox} ${oy - 22} H ${ox + plotPxW} M ${ox} ${oy - 27} V ${oy - 17} M ${ox + plotPxW} ${oy - 27} V ${oy - 17}`} stroke="#4F4535" strokeWidth="1.2" />
          <text x={ox + plotPxW / 2} y={oy - 30} textAnchor="middle" fontSize="12" fontWeight="600" fill="#1C1710">
            Plot Width: {plan.plotWidthFt} ft ({(plan.plotWidthFt * 0.3048).toFixed(1)} m)
          </text>

          <path d={`M ${ox - 24} ${oy} V ${oy + plotPxD} M ${ox - 29} ${oy} H ${ox - 19} M ${ox - 29} ${oy + plotPxD} H ${ox - 19}`} stroke="#4F4535" strokeWidth="1.2" />
          <text
            transform={`translate(${ox - 34} ${oy + plotPxD / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            fill="#1C1710"
          >
            Plot Length: {plan.plotLengthFt} ft ({(plan.plotLengthFt * 0.3048).toFixed(1)} m)
          </text>

          {/* Building Footprint Outline */}
          <rect
            x={ox + plan.setbacksFt.left * scale}
            y={oy + plan.setbacksFt.rear * scale}
            width={plan.footprintWidthFt * scale}
            height={plan.footprintDepthFt * scale}
            fill={plan.style.exteriorColor}
            stroke={plan.style.accentColor}
            strokeWidth="2.5"
          />

          {/* Rooms on Selected Floor */}
          {floorRooms.map((room) => {
            const rx = ox + room.xFt * scale;
            const ry = oy + room.yFt * scale;
            const rw = room.widthFt * scale;
            const rd = room.depthFt * scale;
            const isSelected = selectedRoomId === room.id;

            return (
              <g
                key={room.id}
                data-room-id={room.id}
                onClick={() => onSelectRoom?.(room.id)}
                className="cursor-pointer"
              >
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rd}
                  fill={ROOM_FILL[room.kind]}
                  stroke={isSelected ? '#DBB42C' : '#1C1710'}
                  strokeWidth={isSelected ? '2.4' : '1.4'}
                  strokeDasharray={room.kind === 'garden' || room.kind === 'parking' ? '5 3' : undefined}
                />

                {/* Staircase Tread Lines */}
                {room.kind === 'staircase' &&
                  Array.from({ length: 7 }, (_, s) => (
                    <line
                      key={s}
                      x1={rx + 4}
                      y1={ry + ((s + 1) / 8) * rd}
                      x2={rx + rw - 4}
                      y2={ry + ((s + 1) / 8) * rd}
                      stroke="#6B5E48"
                      strokeWidth="1"
                    />
                  ))}

                {/* Kitchen L-Counter Indicator */}
                {room.kind === 'kitchen' && (
                  <path
                    d={`M ${rx + 5} ${ry + rd - 18} H ${rx + rw - 6} M ${rx + rw - 16} ${ry + 6} V ${ry + rd - 18}`}
                    stroke="#C47D4E"
                    strokeWidth="6"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                )}

                {/* Parking Vehicle Bay Dashed Box */}
                {room.kind === 'parking' && (
                  <rect
                    x={rx + 10}
                    y={ry + 6}
                    width={Math.max(20, rw - 20)}
                    height={Math.max(16, rd - 12)}
                    rx="6"
                    fill="none"
                    stroke="#6B5E48"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Room Label & Dimensions */}
                <text
                  x={rx + rw / 2}
                  y={ry + rd / 2 - 4}
                  textAnchor="middle"
                  fontSize={Math.max(9, Math.min(12.5, rw / 9))}
                  fontWeight="700"
                  fill="#1C1710"
                >
                  {room.label}
                </text>
                <text
                  x={rx + rw / 2}
                  y={ry + rd / 2 + 12}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#6B5E48"
                >
                  {room.widthFt} × {room.depthFt} ft
                </text>
              </g>
            );
          })}

          {/* Doors & Windows Overlay */}
          {floorRooms.map((room) => renderOpening(room, scale, ox, oy))}

          {/* Entrance & Exit Markers */}
          <g
            transform={`translate(${ox + plan.entrance.xFt * scale}, ${
              oy + plan.entrance.yFt * scale
            })`}
          >
            <polygon points="-7,10 7,10 0,-2" fill="#926C15" />
            <rect x="-46" y="13" width="92" height="17" rx="8" fill="#926C15" />
            <text x="0" y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
              MAIN ENTRANCE
            </text>
          </g>

          <g
            transform={`translate(${ox + plan.exit.xFt * scale}, ${oy + plan.exit.yFt * scale})`}
          >
            <polygon points="-5,-9 5,-9 0,1" fill="#DBB42C" />
            <text x="0" y="-14" textAnchor="middle" fontSize="9" fontWeight="700" fill="#DBB42C">
              REAR EXIT
            </text>
          </g>

          {/* Road Access Strip */}
          <rect
            x={ox - 24}
            y={oy + plotPxD + 14}
            width={plotPxW + 48}
            height="36"
            rx="4"
            fill="#5E6E73"
          />
          <line
            x1={ox - 16}
            y1={oy + plotPxD + 32}
            x2={ox + plotPxW + 16}
            y2={oy + plotPxD + 32}
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeDasharray="16 12"
          />
          <text
            x={ox + plotPxW / 2}
            y={oy + plotPxD + 66}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="600"
            fill="#4F4535"
          >
            {plan.roadAccessFt} ft Access Road ({plan.facing} Frontage) · Utilized{' '}
            {plan.footprintAreaSqFt.toLocaleString('en-IN')} sq ft ({plan.utilizedPlotPct}%) · Open{' '}
            {plan.availableOpenAreaSqFt.toLocaleString('en-IN')} sq ft
          </text>
        </svg>
      </div>

      {/* Bottom Area Summary Bar */}
      <div className="grid grid-cols-2 gap-2 border-t border-[#E6DEC8] bg-white px-4 py-3 text-xs sm:grid-cols-4">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[#6B5E48]">
            Plot Area
          </span>
          <strong className="text-[#1C1710]">
            {plan.totalPlotAreaSqFt.toLocaleString('en-IN')} sq ft
          </strong>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[#6B5E48]">
            Utilized Footprint
          </span>
          <strong className="text-[#926C15]">
            {plan.footprintAreaSqFt.toLocaleString('en-IN')} sq ft ({plan.utilizedPlotPct}%)
          </strong>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[#6B5E48]">
            Available Open Area
          </span>
          <strong className="text-[#1C1710]">
            {plan.availableOpenAreaSqFt.toLocaleString('en-IN')} sq ft
          </strong>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[#6B5E48]">
            Total Built-Up
          </span>
          <strong className="text-[#1C1710]">
            {plan.builtUpAreaSqFt.toLocaleString('en-IN')} sq ft
          </strong>
        </div>
      </div>
    </div>
  );
}
