'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { InstancedMesh, Matrix4 } from 'three';
import type { Design } from '@/lib/engine';
import type { StudioConfig } from '@/lib/studio-architect';

const defaultFinishes = {
  plaster: '#f1e5ce',
  stone: '#a59b89',
  oak: '#aa683b',
  bronze: '#413d37',
  glass: '#436578',
  interior: '#d6af84',
  rail: '#a1c5c8',
  foliage: '#566746',
  tile: '#c6baaa',
  shade: '#756e62',
  solar: '#1e293b',
};

type Finish = keyof typeof defaultFinishes;
type Piece = [number, number, number, number, number, number];

function materialCladdingHex(config?: StudioConfig): string {
  if (!config) return defaultFinishes.stone;
  switch (config.exterior.material) {
    case 'Exposed Brick':
      return '#9e4b35';
    case 'Architectural Concrete':
      return '#94989c';
    case 'Timber Louvers':
      return '#8a5933';
    case 'Stucco Plaster':
      return config.exterior.wallColor;
    default:
      return '#a59b89';
  }
}

function buildResidence(
  { width: w, depth: d, floors, stilt, style }: Design,
  config?: StudioConfig,
  floorFilter: number | 'all' = 'all',
  exploded = false,
  interiorCutaway = false
) {
  const batches = new Map<Finish, Piece[]>();
  function box(
    material: Finish,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number
  ) {
    const pieces = batches.get(material) ?? [];
    pieces.push([x, y, z, width, height, depth]);
    batches.set(material, pieces);
  }

  const base = stilt ? 2.7 : 0;
  const terrace = style === 'linear';
  const split = terrace ? -0.18 : 0.12;
  const floorStride = exploded ? 4.4 : 3.1;

  if (stilt && (floorFilter === 'all' || floorFilter === 0)) {
    for (const x of [-0.44, 0.44]) {
      for (const z of [-0.44, 0, 0.44]) {
        box('stone', x * w, 1.35, z * d, 0.045 * w, 2.7, 0.045 * d);
      }
    }
    box('stone', -0.27 * w, 1.35, -0.24 * d, w * 0.34, 2.7, d * 0.43);
  }

  for (let floor = 0; floor < floors; floor++) {
    if (floorFilter !== 'all' && floor !== floorFilter) continue;

    const y = base + floor * floorStride;
    const left = split + 0.5;
    const right = 0.5 - split;
    const wing = (-0.5 + left / 2) * w;
    const balcony = (split + right / 2) * w;

    box('tile', 0, y + 0.1, 0, w, 0.2, d);

    if (interiorCutaway) {
      // Render recessed rear/side walls & internal partition blades so interior rooms read clearly
      box('plaster', 0, y + 1.4, -0.45 * d, w * 0.96, 2.5, d * 0.06);
      box('plaster', -0.47 * w, y + 1.4, 0, w * 0.05, 2.5, d * 0.9);
      box('interior', 0, y + 1.25, 0.04 * d, w * 0.04, 2.2, d * 0.72);
      box('interior', 0.08 * w, y + 1.25, -0.06 * d, w * 0.65, 2.2, d * 0.04);
      box('oak', -0.2 * w, y + 0.45, 0.1 * d, w * 0.22, 0.55, d * 0.2);
      box('oak', 0.24 * w, y + 0.45, -0.15 * d, w * 0.2, 0.55, d * 0.22);
    } else {
      box('plaster', 0, y + 1.56, -0.11 * d, w * 0.96, 2.75, d * 0.74);
      box('stone', wing, y + 1.56, 0.35 * d, left * w * 0.97, 2.75, 0.27 * d);

      // Front glazing & mullions
      for (const [cx, span, face] of [
        [wing, left * w * 0.74, 0.487 * d],
        [balcony, right * w * 0.94, 0.266 * d],
      ]) {
        box('bronze', cx, y + 1.55, face, span, 2.47, d * 0.008);
        const panels = Math.max(2, Math.min(8, Math.round(span / 1.45)));
        for (let i = 0; i < panels; i++) {
          const px = cx - span / 2 + (span * (i + 0.5)) / panels;
          box('glass', px, y + 1.55, face + d * 0.005, (span / panels) * 0.955, 2.32, d * 0.005);
          box(
            'interior',
            px - (span / panels) * 0.36,
            y + 1.56,
            face + d * 0.009,
            (span / panels) * 0.12,
            2.29,
            d * 0.002
          );
        }
      }

      // Timber louvers on projecting bay
      for (let i = 0; i < 9; i++) {
        box('oak', (-0.486 + i * 0.009) * w, y + 1.56, 0.494 * d, 0.005 * w, 2.73, 0.011 * d);
      }

      // Side windows & overhangs
      for (const side of [-1, 1]) {
        for (let bay = 0; bay < 3; bay++) {
          const z = (-0.34 + bay * 0.205) * d;
          box('bronze', side * 0.482 * w, y + 1.62, z, 0.009 * w, 1.94, 0.148 * d);
          box('glass', side * 0.488 * w, y + 1.62, z, 0.004 * w, 1.79, 0.138 * d);
          box('bronze', side * 0.491 * w, y + 1.62, z, 0.003 * w, 1.79, 0.006 * d);
          box('plaster', side * 0.49 * w, y + 2.65, z, 0.02 * w, 0.1, 0.17 * d);
        }
      }
    }

    if (floor > 0 || stilt) {
      const isJali = config?.exterior.balconyRailingMaterial === 'Traditional Jali';
      box(
        isJali ? 'oak' : 'rail',
        balcony,
        y + 0.72,
        0.479 * d,
        right * w * 0.94,
        0.94,
        d * 0.012
      );
      box('bronze', balcony, y + 1.21, 0.479 * d, right * w * 0.96, 0.055, d * 0.009);
      for (let i = 0; i < 4; i++) {
        box('bronze', (split + right * (0.03 + i * 0.31)) * w, y + 0.7, 0.48 * d, 0.008 * w, 1, d * 0.009);
      }
    }

    box('stone', balcony, y + 0.42, 0.39 * d, right * w * 0.43, 0.43, 0.085 * d);
    for (let i = 0; i < 5; i++) {
      box(
        'foliage',
        balcony + right * w * (i - 2) * 0.075,
        y + 0.71,
        0.39 * d,
        right * w * 0.084,
        0.2 + (i % 2) * 0.13,
        0.069 * d
      );
    }

    box('shade', 0, y + 2.93, 0, w * 0.99, 0.09, d * 0.99);
    box('plaster', 0, y + 3.04, 0, w, 0.16, d);
  }

  // Roof element
  if (floorFilter === 'all' || floorFilter === floors - 1) {
    const topIndex = floorFilter === 'all' ? floors : floorFilter + 1;
    const roof = base + topIndex * floorStride;
    const roofStyle = config?.exterior.roofType ?? 'Pergola Terrace';

    if (roofStyle === 'Sloped Mangalore Tile') {
      for (let step = 0; step < 6; step++) {
        const shrink = 1 - step * 0.14;
        box('shade', 0, roof + 0.14 + step * 0.24, 0, w * 1.04 * shrink, 0.26, d * 1.04 * shrink);
      }
    } else {
      for (const side of [-1, 1]) {
        box('plaster', side * w * 0.49, roof + 0.26, 0, 0.02 * w, 0.48, d);
        box('plaster', 0, roof + 0.26, side * d * 0.49, w, 0.48, 0.02 * d);
      }
      if (roofStyle === 'Pergola Terrace' || config?.outdoor.pergola) {
        for (const x of [-0.39, 0.05]) {
          for (const z of [-0.35, 0.08]) {
            box('bronze', w * x, roof + 0.42, d * z, 0.012 * w, 0.82, 0.012 * d);
          }
        }
        for (let i = 0; i < 12; i++) {
          box('oak', w * (-0.4 + i * 0.042), roof + 0.85, -0.135 * d, 0.019 * w, 0.09, 0.47 * d);
        }
      }
    }

    if (config?.sustainability.solarPanels) {
      for (let i = -2; i <= 2; i++) {
        box('solar', i * w * 0.16, roof + 0.28, -0.22 * d, w * 0.13, 0.08, d * 0.22);
      }
    }

    if (config?.outdoor.terraceGarden) {
      for (let i = -3; i <= 3; i++) {
        box('foliage', i * w * 0.12, roof + 0.34, 0.34 * d, w * 0.1, 0.35, d * 0.12);
      }
    }
  }

  return batches;
}

function FinishBatch({
  finish,
  pieces,
  color,
  glassOpacity,
}: {
  finish: Finish;
  pieces: Piece[];
  color: string;
  glassOpacity?: number;
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new Matrix4();
    pieces.forEach(([x, y, z, w, h, d], i) => {
      matrix.makeScale(w, h, d).setPosition(x, y, z);
      mesh.current!.setMatrixAt(i, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [pieces]);

  const glass = finish === 'glass' || finish === 'rail' || finish === 'solar';
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, pieces.length]}
      castShadow={!glass}
      receiveShadow
    >
      <boxGeometry />
      <meshStandardMaterial
        color={color}
        roughness={glass ? 0.18 : 0.76}
        metalness={finish === 'bronze' || finish === 'solar' ? 0.35 : glass ? 0.25 : 0.04}
        transparent={finish === 'rail' || (finish === 'glass' && glassOpacity !== undefined)}
        opacity={finish === 'rail' ? 0.48 : finish === 'glass' ? glassOpacity ?? 1 : 1}
        depthWrite={finish !== 'rail'}
      />
    </instancedMesh>
  );
}

export function Residence({
  design,
  config,
  floorFilter = 'all',
  exploded = false,
  interiorCutaway = false,
}: {
  design: Design;
  config?: StudioConfig;
  floorFilter?: number | 'all';
  exploded?: boolean;
  interiorCutaway?: boolean;
}) {
  const palette: Record<Finish, string> = useMemo(
    () => ({
      ...defaultFinishes,
      plaster: config?.exterior.wallColor ?? defaultFinishes.plaster,
      shade: config?.exterior.roofColor ?? defaultFinishes.shade,
      bronze: config?.exterior.windowFrameColor ?? defaultFinishes.bronze,
      stone: materialCladdingHex(config),
      glass:
        config?.exterior.glassType === 'Tinted Heat-Reflective'
          ? '#264352'
          : config?.exterior.glassType === 'Frosted Acoustic'
            ? '#93adb8'
            : defaultFinishes.glass,
    }),
    [config]
  );

  const batches = useMemo(
    () => buildResidence(design, config, floorFilter, exploded, interiorCutaway),
    [design, config, floorFilter, exploded, interiorCutaway]
  );

  return (
    <group>
      {[...batches.entries()].map(([finish, pieces]) => (
        <FinishBatch
          key={finish}
          finish={finish}
          pieces={pieces}
          color={palette[finish]}
          glassOpacity={config?.exterior.glassType === 'Clear Double Glazed' ? 0.72 : undefined}
        />
      ))}
    </group>
  );
}
